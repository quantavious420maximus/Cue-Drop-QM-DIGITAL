# 01 · Audit findings checked against the current code

Base: `main` 70c1175 (Titanium Dark merged), worktree `app-ux`. Every finding of `RAPORT-AUDIT-UX.md` is classified against the code, not against the audit's browser capture.

Status values: **VERIFIED** (the code does what the audit saw) · **PARTIALLY VERIFIED** (true in part, or already partly handled) · **NOT PRESENT** (the code does not have the problem) · **REQUIRES VALIDATION** (needs a rendered browser check or a product decision) · **OUTDATED** (the Titanium Dark redesign or a later commit fixed it).

Paths are relative to `app-ux/src/` unless they start with `tests/`, `e2e/` or `docs/`.

Summary: 9 NAV, 9 DASH, 5 DATA, 7 ALERT, 8 MAP, 6 TIME, 4 INTEL, 4 QM, 5 REPORT = 57 findings. VERIFIED 35 · PARTIALLY VERIFIED 16 · REQUIRES VALIDATION 4 · NOT PRESENT 1 (TIME-03, already handled) · 1 keep-as-is (MAP-01). **OUTDATED 0**: the redesign softened DASH-02 and the panel framing but fixed none of the findings outright.

The audit's own labels that it feared were outdated are mostly still in the code: „Totul merge” (now only a tooltip), „Cursorul de timp”, „Vizualizezi 21:10 · nu e acum”, „Lucrează de aici”, „Înapoi la acum”, „Prognoză” (`lib/i18n/dict/control.ts:81-86, 178, 192`, `lib/i18n/dict/ops.ts:33`). The redesign changed the frame, not the words.

---

## 3.1 Navigation

The menu is `lib/nav.ts:35-61`: five groups, 28 entries, plus 5 „Instrumente” (`lib/nav.ts:10-16`) = 33 destinations, exactly the audit's list. The redesign did not regroup it.

| ID | Finding | Status | Evidence |
|---|---|---|---|
| NAV-01 | Logistics under Money | VERIFIED | `lib/nav.ts` group `bani`: Financiar, Venituri, Parteneri, Raport, Logistică. |
| NAV-02 | Events under People and access | VERIFIED | group `oameni` ends with `evenimente` → `/consola/evenimente`. The sidebar header also links the event name to `/consola/evenimente` for who may manage events (`components/shell/console-shell.tsx:39-43`), so the global entry already exists; the menu entry is the duplicate. |
| NAV-03 | Legal with platform functions | VERIFIED | group `platforma`: Integrare, Lansare, Anti-fraudă, Juridic, Creierul, Jurnal QM. |
| NAV-04 | Event Control vs Regie unclear | VERIFIED | `/control` is the operations room; `/regie` is the demo director's desk (scenarios, switches, `/regie/perete`, `/regie/stare`; `app/regie/actions.ts`, organiser/owner). Labels do not say so. Regie is a demo-production tool, not an operations workspace (see 03-BACKLOG note on UX-006). |
| NAV-05 | Oameni vs Echipa overlap | PARTIALLY VERIFIED | `/consola/oameni` is the organiser's people register; `/echipa` is the team workspace of the `echipa` role (`domain/acces/operations.ts` `ECHIPA` set: team tasks). Different purposes, ambiguous names. |
| NAV-06 | Creierul, Jurnal QM, QM assistant fragmented | VERIFIED | `/consola/creierul` (knowledge base, Obsidian export), `/consola/qm` (QM log), QM bubble on `/control` (`components/control/qm-bubble.tsx`). |
| NAV-07 | Bucla, Frontrow branded | VERIFIED | `lib/nav.ts` group `fani`; no subtitle in the item model (`NavItem` has `label` only, `lib/nav.ts:1-7`). |
| NAV-08 | Owner sees everything | PARTIALLY VERIFIED | Role-aware menus exist: a `post` session gets **no menu** and only its own control room (`console-shell.tsx:24-29`); disabled departments hide their sections (`hiddenSections`). Owner and organiser see all 33. No favourites. Authorization does not rely on the menu: pages call `requireView` (`lib/session.ts:57`) and GraphQL goes through `decideOperation` (`domain/acces/operations.ts`). |
| NAV-09 | Search only searches menu pages | VERIFIED | `components/shell/shell-topbar.tsx:19` „The quick jump searches the entries of the menu this session has … nothing more”; ⌘K / Ctrl+K. |

## 3.2 Event Control (`/control`)

Page: `app/control/page.tsx` → `components/control/control-room.tsx` (913 lines).

| ID | Finding | Status | Evidence |
|---|---|---|---|
| DASH-01 | Header mixes event, mode, time, status, actions | VERIFIED | `control-room.tsx:652-711`: title + scope, „Sursă date” picker or data chip, ops chip (owner), location indicator (≥2xl), clock + day + 3 badges + gate hours, Messages, Siguranță/Evacuează, Anunță, „…” menu (brief, sources, guided tour, demo clock picker, language). Up to 11 controls in one bar. |
| DASH-02 | „Totul merge” as status | PARTIALLY VERIFIED | Now a small chip labelled „Stare” linking to `/regie/stare`, owner only; „Totul merge” remains as its tooltip and aria text (`components/control/ops-chip.tsx:41-46`, `lib/i18n/dict/ops.ts:33`). It reports technical health (store, switches, services), never festival incidents; the wording still invites the confusion. |
| DASH-03 | KPI scope varies with selection | PARTIALLY VERIFIED | Zone open: the strip switches to „Zonă / Oameni în zonă / Probleme în zonă / De tură în zonă” (`control-room.tsx:594`, `domain/control/zone-block.ts:83-87`); details say „în partea ta”, „toată organizația” (`domain/control/view.ts:390-394`). No explicit scope chip on the strip; the scope is only in the tile labels and the breadcrumb. |
| DASH-04 | Attention panel mixes safety and business | PARTIALLY VERIFIED | Issues split into „Operațional” and „Financiar” tabs with separate counts; finance grouped by department and closed (`components/control/issue-list.tsx:36-110`, `domain/control/issue-groups.ts`); the KPI says „3 operaționale · 13 financiare”. Still in one column with handoffs, forecasts, staff strip and four boards (`control-room.tsx:859-896`). |
| DASH-05 | Evacuation beside routine communication | VERIFIED (safeguards present) | Destructive „Evacuează” button next to Messages and Anunță (`control-room.tsx:685-687`). Safeguards verified in 02-P0.md UX-003. |
| DASH-06 | Selected sector shows too much | VERIFIED | Left sheet for a zone: departments, zone figures, public facts, issues, people list, finance panel (firms, contracts, overdue invoices, stock), org explorer (`control-room.tsx:774-811`). For a place: figures, finance panel, stage programme, dispatches, issues, org explorer. No tabs. |
| DASH-07 | Activity mixes routine, AI proposals, actions | VERIFIED | Ticker: 14 newest journal lines plus set starts (`domain/control/view.ts:355-366`, `control-room.tsx:817-832`); no filter, no lifecycle mark. |
| DASH-08 | „Se actualizează” is not freshness | PARTIALLY VERIFIED | Live source: chip with freshness and stale state (`components/control/data-source.tsx`, `DataNotice`); `live.on` „Se actualizează singur” in the live bar. Simulare: no last-sync time for the operator (the picker replaces the chip, `control-room.tsx:659-660`); offline is announced only to screen readers (`control-room.tsx:688`). |
| DASH-09 | Message count alone | VERIFIED | `MessageButton unread={view.messaging.unread}` (`control-room.tsx:685`); no split between mentions, handoffs and conversations in the badge. |

## 3.3 Data consistency

Full trace in 02-P0.md (UX-001).

| ID | Finding | Status | Evidence |
|---|---|---|---|
| DATA-01 | Different occupancy for one sector | VERIFIED (cause found) | Same definition; different moments: one-off `ZonePanel` fetch that ignores the cursor (`control-room.tsx:188-200`), `applyFrame` not updating `view.zone` (`components/control/frames.ts:45-72`), 900 ms count-up (`animated-number.tsx`). |
| DATA-02 | Bar stock differs between panels | VERIFIED (real bug) | `twin/financiar-resolvers.ts:17` passes `financeNow()` to `stockAt()`; offset applied twice. `tests/ux/p0-snapshot.test.ts` (2 skipped tests fail when enabled). Pitch hard evening: bar-6 14.4% on the board vs 7.3% in the place sheet. |
| DATA-03 | Header and timeline show different times | VERIFIED | Header: simulated control clock (`view.clock`, `domain/control/view.ts:382`). Ticker: real journal instants in Europe/Bucharest (`lib/live-client.ts:30-52`, `control-room.tsx:824`). With the demo clock at 21:45 the ticker shows the real hour. |
| DATA-04 | July simulation beside Nov/Dec records | VERIFIED | Accounts are read on their own calendar around `REFERENCE_DAY` 2026-11-26 (`domain/financiar/clock.ts:16-21`, `domain/financiar/seed.ts:10`), the festival day is in July. By design; not labelled on screen. |
| DATA-05 | Report KPI and narrative differ | VERIFIED | Page KPIs from `reportFacts` at render; „Scrie cu Claude” recomputes facts at POST time (`lib/report-server.ts:36-41`) and the client replaces only the text (`components/bani/report-summary.tsx:25-28`). |

## 3.4 Map and digital twin

| ID | Finding | Status | Evidence |
|---|---|---|---|
| MAP-01 | Keep 3D and flat | NOT A DEFECT (keep) | 3D `components/harta3d/*`, flat `components/harta/*`, switch in `components/control/control-map.tsx:343-348`. |
| MAP-02 | Cinematic tour among operational controls | PARTIALLY VERIFIED | `secondary` group (tour, quality, heat, legend, flat) inline only when the control bar is ≥1300 px, otherwise behind „…” (`control-map.tsx:277-296`). |
| MAP-03 | Rendering quality exposed | PARTIALLY VERIFIED | Same `secondary` group. |
| MAP-04 | Heatmap without coverage explanation | PARTIALLY VERIFIED | Header indicator „Locație activă: X% din cei din incintă (n, simulat/live)” for organiser/owner at ≥2xl only (`control-room.tsx:662-672`); the heat layer itself has no coverage note. |
| MAP-05 | Legend not contextual | REQUIRES VALIDATION | `components/harta3d/legend.tsx` toggled by a button; needs a rendered check of what it lists per layer. |
| MAP-06 | Department filter scattered | PARTIALLY VERIFIED | A department is picked from the zone sheet (`ZoneDepartments`, `control-room.tsx:283-307`) or the org explorer; no filter control on the map. |
| MAP-07 | Repeated map controls | REQUIRES VALIDATION | Pan pad, zoom, full screen, overview appear once each in the code (`control-map.tsx:106, 333-388`); the audit's text capture may have included the responsive „…” copy. Needs a rendered check. |
| MAP-08 | Observed vs estimated vs simulated not distinguished | PARTIALLY VERIFIED | Source shown once (data chip / picker), place figures carry „(simulat)/(live)/(parțial live)” (`control-room.tsx:791`); forecasts are a separate board; coverage gaps are not drawn. |

## 3.5 Timeline and time states

| ID | Finding | Status | Evidence |
|---|---|---|---|
| TIME-01 | „Cursorul de timp” label | VERIFIED | `lib/i18n/dict/control.ts:192, 368`. |
| TIME-02 | „Vizualizezi 21:10 · nu e acum” | VERIFIED | `control.ts:81`; banner `control-room.tsx:713-723`. |
| TIME-03 | „Lucrează de aici” only meaningful in simulation | NOT PRESENT (already handled) | Button shown only when `view.data.source === 'simulator'` and the session may move the clock (`control-room.tsx:347, 719`); server refuses Live (`domain/control/take.ts:231`). The wording can still be clearer. |
| TIME-04 | „Înapoi la acum” | VERIFIED | `control.ts:86`. |
| TIME-05 | „Seturi” / „Prognoză” labels | PARTIALLY VERIFIED | Lower-case legend words „seturi”, „probleme”, „prognoză” in the time band (`control.ts:207-209`); „Prognoză” board title (`control.ts:178`). |
| TIME-06 | Environment and time are one control | VERIFIED | Source picker (environment) in the header; cursor (time) in the bottom band; demo clock in the „…” menu. Three controls for two axes, plus „program reluat, ediția 2026” and „ceas demo” badges (`control-room.tsx:674-683`). Valid/invalid combinations are enforced in code (Live has no future: `ctl.tl.noFuture`; anchor refused in Live) but not explained in one place. |

## 3.6 Operational intelligence panel

| ID | Finding | Status | Evidence |
|---|---|---|---|
| INTEL-01 | Organised by category, not by decision | VERIFIED | Right column order: staff strip, handoffs, „Urmează” forecasts, issues (2 tabs), Sectoare, Porți, Stoc, Prognoză, Problemele zilei (`control-room.tsx:845-896`). |
| INTEL-02 | Alert lacks owner, next step, status | PARTIALLY VERIFIED | Issue card has severity, place, since, headline, responsibility chain (noticed / first responder / coordinates / decides / informed), suggested actions, progress stage (`domain/control/view.ts:40-62`, `components/control/issue-card.tsx`). Missing: one-line „next step” and a deep link to the exact record. |
| INTEL-03 | Forecast vs fact | PARTIALLY VERIFIED | Forecasts are separate („Urmează”, never counted as issues, `view.ts:179`), with an accuracy view (`view.ts:181`); no uncertainty band on the values. |
| INTEL-04 | Panel title | VERIFIED | „Inteligență operațională · Alerte, stare operațională și previziuni” (`control.ts:193-194`) above „Ce cere atenție”: two headings for one column. |

## 3.7 Signals „Ce arde azi” (`/consola/semnale`)

Page `app/consola/semnale/page.tsx`, builder `domain/consola/signals.ts`.

| ID | Finding | Status | Evidence |
|---|---|---|---|
| ALERT-01 | One alert per assignment | VERIFIED | `signals.ts:118-138`: one signal per open logistics task due in 3 days; the tasks created for each person sent by a control action are separate tasks (`domain/control/take.ts:148`), so five agents sent give five urgent lines. No parent id is stored on the task to group by. |
| ALERT-02 | Duplicated deadline | VERIFIED | Detail already says „Termen: …” (`signals.ts:131`) and the row appends „ · Termen: …” from `sem.due` (`semnale/page.tsx:98`, `lib/i18n/dict/registre.ts:52`). |
| ALERT-03 | Raw legal keys (`checkin.fee`, `age`) | VERIFIED | `signals.ts:30` „Contradicție la „${c.key}””. A humaniser exists (`lib/i18n/rule-name.ts`) and is used only on `/consola/juridic`. |
| ALERT-04 | 17 of 20 urgent | VERIFIED (rule) | Overdue task = severity 3, legal contradiction = 3, conflict support case = 3 (`signals.ts:30, 60, 128`). Three levels only (`punct.sev.1-3`). |
| ALERT-05 | Links to broad modules | VERIFIED | `href: '/consola/juridic'`, `'/consola/logistica'`, `'/consola/anti-frauda'`, `'/consola/suport'`, `'/consola/lansare'` (`signals.ts:34, 50, 69, 100, 113, 132, 152, 170, 193`). Exceptions with exact links: clips (`?c=<campaign>`) and incidents (`/consola/incident/<id>`, l. 204). |
| ALERT-06 | One stream for all categories | VERIFIED | One list sorted by severity; no filter (`semnale/page.tsx:89-104`). |
| ALERT-07 | Legal alerts name other documents | VERIFIED | Detail lists `value în document` for each rule (`signals.ts:31`); only the invented dataset is shown (l. 26). |

## 3.8 QM

| ID | Finding | Status | Evidence |
|---|---|---|---|
| QM-01 | Lifecycle states not explicit | PARTIALLY VERIFIED | Client states idle / listening / thinking / speaking (`components/control/use-qm.ts:12`) plus a pending „Confirmi?” (`use-qm.ts:96, 305`) and `did` (actions carried out). No visible „submitted / acknowledged / verified” stage. |
| QM-02 | Approval is not execution | PARTIALLY VERIFIED | Writes run through the same domain functions as the buttons and report their result; heavy actions need a signed single-use „Confirmi?” (`domain/qm/confirm.ts`); the owner's complete orders run at once (`domain/qm/direct.ts:17-35`). The answer text says „sent / accepted”, which is what the domain returned. |
| QM-03 | Permissions | VERIFIED (enforced) | QM uses the session's scope (`lib/qm-server.ts:181`), refuses writes while viewing another moment (`domain/qm/tools.ts:28`), refuses announcements outside organiser/owner (`base-tools.ts:707-709`). |
| QM-04 | Historical view vs QM orders | VERIFIED (design conflict) | An owner/organiser order in Simulare silently makes the viewed moment the present (`domain/qm/turn.ts:104-125`), skipping the explicit „Lucrează de aici” step. See 02-P0.md. |

## 3.9 Report (`/consola/raport`)

| ID | Finding | Status | Evidence |
|---|---|---|---|
| REP-01 | English page with Romanian summary | VERIFIED | Local template follows the language (`app/consola/raport/page.tsx:57`), but the model writes Romanian only (`domain/bani/report-text.ts:9`) and a server-side fallback text replaces the localised one; the UI says „Rezumatul scris de Claude e în română” (`lib/i18n/dict/pages.ts:238`). |
| REP-02 | KPI vs narrative figures | VERIFIED | See DATA-05. |
| REP-03 | Technical AI error text | VERIFIED | `pg.rep.fallback`: „lipsește cheia sau cifrele nu au trecut verificarea” (`pages.ts:234`). |
| REP-04 | Facts mixed with recommendations | REQUIRES VALIDATION | Needs a reading of the template output; not checked in a browser. |
| REP-05 | `n/a` metrics | REQUIRES VALIDATION | Not found as a literal in `raport/page.tsx` or `domain/bani/report.ts`; may come from the export tables. Needs a rendered page. |

## Additional findings from the code (not in the audit)

| ID | Finding | Evidence |
|---|---|---|
| NEW-01 | Pitch-visible stock mismatch on the hard evening: bar-6 14% on the board, 7% in the place sheet | 02-P0.md UX-001; probe on the prepared state. |
| NEW-02 | Hard evening stop leaves its decisions and tasks in the Live register | `domain/scenarii/seara-grea.ts:99-125`; `tests/ux/p0-isolation.test.ts`. |
| NEW-03 | Decisions from Event Control always say „date simulate”, even with Live | `domain/control/take.ts:137`. |
| NEW-04 | Participant announcements: one click, no server duplicate guard; a finance head can send one through revenue advice | `twin/teren-resolvers.ts:101`, `domain/bani/advice.ts:192`; `tests/ux/p0-emergency.test.ts`. |
| NEW-05 | No e2e covers evacuation or the announcement panel | `grep -i evacu e2e/` empty. |
| NEW-06 | Source switch and demo clock are global for every session | `twin/control-resolvers.ts:126-145`, `domain/control/state.ts:39`. |
| NEW-07 | Event Control right column holds up to 9 sections; the left sheet up to 7 blocks; every number has a sub-line of explanation | `control-room.tsx:774-896`. This is the code behind the owner's „too much text, buttons left and right”. |
