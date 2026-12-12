# SCENA — Comprehensive UI/UX & Product Architecture Audit

**Version:** 1.0 | **Date:** 4 December 2026  
**Application:** https://scena-demo.vercel.app/control  
**Context:** Event Operations · Beach, Please! · NIBIRU, Costinești · Owner workspace  
**Purpose:** Read-only product assessment and engineering context for the separate SCENA master implementation prompt.

> **Instructions for the receiving engineering agent:** Read this entire report before acting on the separate implementation prompt. Treat observed interface content as evidence, heuristic assessments as expert judgments, and proposed designs as recommendations requiring repository validation. This report does not authorize implementation, deployment or any operational action. Do not treat illustrative data as live telemetry. No demo credentials are included.

## Contents

1. Executive summary and strategic architecture
2. UX scorecard
3. Component-by-component audit
4. Optimized information architecture
5. Screen redesign specifications and wireframes
6. User journeys and workflow engineering
7. Design system recommendations
8. Feature classification
9. Prioritized implementation roadmap
10. Engineering-ready backlog (22 tasks)
11. Usability validation plan
12. Final assessment, assumptions and evidence limitations

---

## 1. Executive summary

### 1.1 Core insight

SCENA does not primarily have a functionality problem. It has an **information hierarchy, operational context and complexity management problem**.

The accessible demo already exposes an extensive interconnected ecosystem:

| Capability | Observed interface evidence |
|---|---|
| Festival digital twin | 3D and flat maps, sectors, capacity, personnel and location heatmap |
| QM intelligence | Voice controls, proposed decisions, assignment records and decision references |
| Workforce management | Departments, personnel, accreditation and organizational structure destinations |
| Incident management | Alerts, incident log, intervention-related activity and responsibility chains |
| Temporal operations | Timeline, playback, simulation and historical inspection |
| Financial operations | Contracts, suppliers, invoices, revenue and reporting |
| Resource management | Stock, replenishment and logistics |
| Entertainment ecosystem | Studio, clips, fan engagement, artist-related and recommendation modules |

The presence of these capabilities and labels is evidenced by the interface; their full implementation and integration have not been independently verified.

SCENA should not become a collection of dashboards. It should become a **context-aware Event Operating System**. Exposing every organizational capability simultaneously risks creating substantial cognitive burden. The interface should prioritize information according to user role, event, department, responsibilities, event phase, selected location, urgency and whether the user is monitoring, investigating or executing an action.

### 1.2 Strategic product architecture

```text
┌──────────────────────────────────────────────────────────┐
│ STRATEGIC COMMAND                                        │
│ Event director / executive management                    │
│ Whole-event awareness, decisions, cross-department work   │
└──────────────────────────┬───────────────────────────────┘
                           ↕
┌──────────────────────────────────────────────────────────┐
│ TACTICAL MANAGEMENT                                      │
│ Department heads / zone managers                         │
│ Department performance, resources, tasks, escalation     │
└──────────────────────────┬───────────────────────────────┘
                           ↕
┌──────────────────────────────────────────────────────────┐
│ FIELD OPERATIONS                                         │
│ Security / staff / technicians / runners                 │
│ Personal tasks, location, reporting, acknowledgment       │
└──────────────────────────┬───────────────────────────────┘
                           ↕
         Shared data, permissions, event context and QM
```

All three levels should interact with the same underlying ecosystem. Adapt the interface to the user rather than duplicating business logic or creating disconnected products. The software should understand organizational complexity so the user does not have to.

### 1.3 Audit method and boundaries

The supplied screenshot-based master brief was adapted to read-only inspection of authenticated browser content. The primary Romanian deployment exposed Event Control, a selected-sector state, navigation, timeline, operational intelligence and Signals content. A separate open English deployment exposed a whole-event view and an after-event report. The browser returned interface text, controls, links and some accessible names, not rendered screenshots or interaction test results. No actions, messages, emergency commands or records were modified. The alternate deployment may be a different build; verify findings against the primary application and repository.

Evidence conventions:

- **Observed:** directly visible text, control, link or value in the captured browser content.
- **Inference:** a potential usability consequence or interpretation of observed content, not observed human behavior.
- **Proposal:** a recommended design or engineering change, not existing functionality.
- **Validation required:** interaction, permission, performance, data architecture, visual or accessibility claim not established by the available evidence.

---

## 2. UX scorecard

**Provisional overall product experience: 68/100.** This is a qualitative heuristic judgment carried over from the original audit, not a weighted composite or measured usability result. Proposed target: 90+/100 after implementation and validation, not a guaranteed outcome.

| Dimension | Score / 100 | Reasoning |
|---|---:|---|
| First-time user experience | 48 | Numerous modules, controls and operational concepts imply a steep learning curve. |
| Ease of use | 59 | Contextual controls exist, but users must distinguish overlapping operational states. |
| Navigation | 64 | Grouped categories and a command palette exist; some modules are placed in counterintuitive categories. |
| Feature discoverability | 58 | Functional names coexist with ambiguous and branded terminology. |
| Information architecture | 65 | Strong apparent relationships; inadequate separation of operational domains. |
| Visual hierarchy | Unverified | Rendered layout, prominence and visual spacing not inspected. |
| Visual interface consistency | Unverified | Cross-screen visual design not inspected. |
| Cognitive load management | 46 | Event Control exposes many metrics, map controls, timelines, departments and business records. |
| Accessibility compliance | Unverified | Some accessible names were observed; no keyboard, screen reader or contrast tests. |
| Workflow architecture / efficiency | 73 | Location-based actions and linked operational records are promising; actual time and click counts unverified. |
| Error prevention design | 66 | Historical mode includes an explicit action gate; other safety mechanisms require testing. |
| System feedback | 72 | Status indicators, forecasts and activity records exist, but scope and semantics can be ambiguous. |
| Responsive design | Unverified | No viewport rendering or touch testing. |
| Power-user experience | 86 | Extensive controls, shortcuts, simulation, timeline and organizational access. |
| Overall product experience | 68 | Strong breadth, with material opportunities for clarity and trust. |
| Functional integration (supplementary) | 85 | Operational, financial, personnel and intelligence modules appear connected at interface level. |

---

## 3. Comprehensive component audit

### 3.1 Global navigation

The captured owner interface exposes approximately 33 navigation destinations across six groups:

| Existing group | Count | Destinations |
|---|---:|---|
| Acum / Now | 5 | Event Control, Ce arde azi, Mesaje, Jurnal incidente, Decizii |
| Oameni și acces / People and access | 5 | Structura, Oameni, Acreditări, Poartă, Evenimente |
| Bani / Money | 5 | Financiar, Venituri, Parteneri, Raport, Logistică |
| Fani și conținut / Fans and content | 7 | Studio, Clipuri, Bucla, Frontrow, Mesajul artistului, Recomandări, Suport |
| Platformă / Platform | 6 | Integrare, Lansare, Anti-fraudă, Juridic, Creierul, Jurnal QM |
| Instrumente / Tools | 5 | Start, Regie, Coduri QR, Echipa, Program |

The quantity is not intrinsically excessive for enterprise software. Categorization, naming, discoverability and role-relevant exposure determine whether it is usable.

| ID | Observed issue / inference | User impact | Recommendation | Priority |
|---|---|---|---|---|
| NAV-01 | Logistics is under Money | Operational managers may search the wrong domain | Move to Operations & Resources | P1 |
| NAV-02 | Events is under People and Access | Event switching and administration are conceptually misplaced | Move into global workspace management | P1 |
| NAV-03 | Legal is grouped with technical platform functions | Governance responsibilities harder to discover | Create Governance & Compliance domain | P2 |
| NAV-04 | Event Control and Regie are separate destinations with unclear relationship from labels | Users may not know which workspace to open | Verify responsibilities and explain the distinction | P1 |
| NAV-05 | People and Team may be interpreted as overlapping modules | Repeated navigation and wrong destination | Clarify management versus employee workspace, subject to verification | P1 |
| NAV-06 | The Brain, QM Log and contextual QM assistant are related concepts | Fragmented understanding of intelligence functions | Unify under Intelligence while retaining contextual access | P1 |
| NAV-07 | The Loop and Frontrow are branded names | First-time users need context | Add descriptive subtitles or labels | P2 |
| NAV-08 | Owner navigation exposes the entire ecosystem | Potential information overload for specialized roles | Role-aware navigation and customizable favorites | P1 |
| NAV-09 | Search explicitly describes searching menu pages | Finding actual operational entities may require extra navigation | Extend existing search to authorized entities where supported | P2 |

**Keep:** event selector, grouped navigation, command palette (⌘K indicated), language selector and existing keyboard shortcuts. Refine them rather than rebuilding unnecessarily. Verify whether role-specific navigation already exists.

### 3.2 Event Control dashboard (`/control`)

Event Control is the strategically central screen: monitoring, spatial visualization, staff coordination, resources, decision history, simulations and intelligence. Separate these into interaction layers rather than permanently exposing all information.

| ID | Component / evidence | User impact | Recommendation | Priority |
|---|---|---|---|---|
| DASH-01 | Header combines event, mode, time, status and action controls | Competing context and decisions | Persistent operational context bar | P1 |
| DASH-02 | Status label `Totul merge` / `All good` | Technical health may be mistaken for overall operational safety | Distinguish technical system health from operational health | P1 |
| DASH-03 | KPI scopes vary with selected sector | Misinterpretation of local vs whole-event figures | Label event, sector and department scope | P1 |
| DASH-04 | Attention panel exposes handoffs, operational and financial issues | Safety and routine business work may compete | Prioritize critical incidents and approvals separately | P1 |
| DASH-05 | Evacuation is listed alongside routine communication | High-impact action requires clear safeguards | Dedicated emergency interaction with explicit permissions and scope | P0* |
| DASH-06 | Selected sector includes departments, employees, contracts and inventory | Excessive context at once | Consistent contextual inspector tabs | P1 |
| DASH-07 | Activity history includes routine updates, AI proposals and actions | Harder to follow decision lifecycle | Event-type filters and lifecycle indicators | P2 |
| DASH-08 | `Se actualizează` / `updating` | Does not establish data freshness | Last successful sync, connectivity and stale-data status | P1 |
| DASH-09 | Message counts such as 89 | Count alone does not establish importance | Differentiate actionable unread, mentions and ordinary conversations | P2 |

*P0 is a safety-critical validation requirement, not proof that existing evacuation safeguards are defective. Do not introduce delays contrary to approved emergency procedures.*

Every component should answer: What is happening? What needs attention? What can I do? Has it been completed? Secondary information should be available on demand.

### 3.3 Data consistency and operational trust

Observed within one captured Romanian selected-sector state:

| Location / component | Value | Capacity or interpretation |
|---|---:|---|
| Nibiru Arena zone KPI | 13,919 | 80% of 17,400 |
| Sector detail | 13,985 | 80% of 17,400 |
| Intelligence panel | 14,056 | 81% of 17,400 |
| Bar 3 resource detail | 82% | Stock across 8 products, simulated |
| Bar 3 intelligence panel | 55% | Estimated remaining stock; ~339 minutes |

These are captured interface values, not real-world festival measurements. A browser capture can span refresh cycles. The differences could result from asynchronous updates, independent snapshots, different aggregation definitions or legitimate scope differences. They do not prove a backend defect.

| ID | Validation finding | Required outcome |
|---|---|---|
| DATA-01 | Different occupancy values for the same named sector | Shared authoritative snapshot when scope, definition and time are the same |
| DATA-02 | Bar 3 stock differs between panels | Align definitions or clearly label legitimate differences |
| DATA-03 | Header and timeline expose different displayed times in alternate captured state | Explicit clock semantics and synchronized rendering where appropriate |
| DATA-04 | July simulation alongside November/December business records | Differentiate simulation clock and real/calendar record time |
| DATA-05 | Alternate deployment report KPI and narrative figures differ | Generate both from a frozen reporting snapshot |

Recommended architecture (conceptual; inspect existing state management before creating new services):

```text
APIs / event streams / telemetry
             ↓
Authoritative event state
             ↓
Operational snapshot
[event | environment | scope | time | version | source | freshness]
             ↓
     ┌───────┼───────────┐
     ↓       ↓           ↓
Dashboard  Digital twin  Intelligence / QM
KPIs       map data      alerts and proposals
```

Same metric + same definition + same scope + same timestamp should have the same meaning and value. Legitimate differences should be labeled. P0 validation for safety-critical telemetry; P1 for other metrics.

### 3.4 Festival map and digital twin

The map is potentially SCENA's strongest interface differentiator. Existing controls include 3D/flat modes, zoom, panning, full screen, overview, cinematic tour, rendering quality, heatmap, legend, spatial hierarchy and department filtering.

| Component | Classification | Recommendation |
|---|---|---|
| 3D festival map | KEEP | Preserve immersive digital twin |
| Flat map | KEEP | Maintain fast operational alternative |
| Zoom and pan | KEEP | Standardize placement and interaction |
| Full screen | KEEP | Preserve keyboard support |
| Cinematic tour | RELOCATE | Presentation/overview controls |
| Rendering quality | HIDE | Map settings, accessible on demand |
| Heatmap | IMPROVE | Explain coverage, source and limitations |
| Legend | IMPROVE | Contextual to enabled layers |
| Department filtering | IMPROVE | Consolidate in a dedicated filter interface |
| Map breadcrumb | KEEP | Preserve spatial hierarchy |
| Selected location details | SIMPLIFY | Structured inspector panel |
| Repeated map controls | MERGE | Only where actual redundancy is verified; text capture may include hidden/responsive controls |

**Proposed map layer selector** (conceptual; only implement layers supported by data, privacy, permissions and verified use cases):

```text
MAP LAYERS
[x] Crowd density
[ ] Security personnel
[ ] Medical teams
[x] Operational incidents
[x] Gates and queues
[ ] Bars and inventory
[ ] Technical infrastructure
[ ] Staff assignments
[ ] Emergency infrastructure
3 layers enabled                          [Reset]
```

Role presets: Event Director (overview); Security (crowd/incident context); Logistics (supplies, inventory, assignments); Production (stages, technicians, schedules); Medical (authorized medical resources and incident information). Critical alerts must not become inaccessible because of ordinary preference filters. Restrict sensitive personnel information appropriately.

**Location coverage:** the interface disclosed 53% location coverage in one captured Romanian state and 36% in the alternate English state. Do not imply that a partial location heatmap represents all attendees. Distinguish observed location data, estimated occupancy, simulated data and unavailable coverage.

### 3.5 Timeline and temporal operations

The timeline supports simulation, historical investigation, forecasts and post-event analysis. The UI exposes simulation time, currently viewed time, operational present, historical playback, future forecast and calendar-dated records. These must not be interchangeable.

| Presentation state | Intended behavior |
|---|---|
| Live | Current operational data; authorized actions enabled |
| Simulation | Scenario data; actions isolated from live operations |
| Replay | Historical inspection; read-only by default |
| Forecast | Predicted conditions, explicitly estimates rather than observations |

Engineering distinction: execution environment (live/simulation) and temporal view (present/replay/forecast) are separate axes. Determine valid combinations from the actual application. Existing simulation and replay may overlap internally.

| Existing Romanian label | Suggested Romanian replacement |
|---|---|
| Cursorul de timp | Cronologie operațională |
| Vizualizezi 21:10 · nu e acum | Redare istorică · 21:10 |
| Lucrează de aici | Continuă simularea de la 21:10 (only in simulation context) |
| Înapoi la acum | Revino la prezent |
| Seturi | Program artiști |
| Prognoză | Estimări operaționale |

**Preserve and strengthen:** the existing explicit acknowledgment before acting from an inspected historical moment. Users should never accidentally modify real operations because they misunderstood a simulation or replay state. Test permission and server-side enforcement; a client label alone is insufficient.

### 3.6 Operational Intelligence panel

Observed panel content: attention counts, operational and financial classifications, handoffs, sectors, gate activity, stock, forecasts and responsibility chains. Organize around decisions rather than categories of available information.

Example of an observed low-stock alert from the alternate English demo: Bar 6, 15% remaining, estimated 127 minutes, responsibility chain covering bar staff, bar lead, replenishment coordination and decision authority.

```text
ACTIONABLE INTELLIGENCE                         View all
┌──────────────────────────────────────────────────────┐
│ IMPORTANT                       Bar 6                │
│ Low inventory                                        │
│ Remaining stock: 15%   Estimated duration: 127 min   │
│ Responsible department: Bar Operations              │
│ Next step: Review replenishment requirements        │
│                                [Review details]     │
└──────────────────────────────────────────────────────┘
```

Each alert should expose severity, affected entity, current state, business impact, detection time, responsible owner, recommended action, decision authority and execution status. Forecast values must be distinguished from facts and carry freshness and uncertainty metadata where available.

### 3.7 Signals — Ce arde azi (`/consola/semnale`)

The Romanian captured signals content displayed 20 total signals, 17 urgent, 2 important, 1 to watch and 14 associated with logistics. Several signals referred to overdue individual assignments tied to an apparent shared operational objective. Five security employees, for instance, were individually flagged for intervention-related assignments. Their exact parent relationship requires repository confirmation.

```text
CURRENT                                  PROPOSED
Urgent — overdue agent 1                 Urgent — Security assignment
Urgent — overdue agent 2                   Location: Beach, Please! Stage
Urgent — overdue agent 3                   Department: Security
Urgent — overdue agent 4                   5 outstanding personnel tasks
Urgent — overdue agent 5                   [Expand all 5 assignments]
```

Group only by verified parent incident or assignment. Preserve individual accountability, severity, ownership, deadlines and counts. Distinguish parent issue count from child assignment count.

| ID | Finding | Recommendation | Priority |
|---|---|---|---|
| ALERT-01 | Multiple related-looking employee assignment alerts | Parent-child grouping where verified | P1 |
| ALERT-02 | Deadline text appears duplicated | Normalize descriptions | P2 |
| ALERT-03 | Legal labels expose keys such as `age`, `checkin.fee`, `personalize.deadline`, `refund.deadline` | Human-readable field labels | P2 |
| ALERT-04 | 17 of 20 signals classified urgent | Validate severity rules; distinguish critical, urgent, important and informational | P1 |
| ALERT-05 | Resolution links often target broad module routes | Deep-link to exact affected entity where supported | P1 |
| ALERT-06 | Operational, legal, content and commercial signals share a priority stream | Role, category, event and severity filters | P1 |
| ALERT-07 | Legal alerts reference other named event documents | Make cross-event scope explicit | P1 |

Never allow an AI summary to automatically downgrade safety-critical alerts. Keep links to individual records and ensure access boundaries are respected.

### 3.8 QM — Operational AI

QM should be an operational orchestration interface, not merely a chatbot. The inspected interface includes voice controls, proposals, assignment activity and decision links. Actual execution semantics and backend permissions remain unverified.

```text
Understand → Resolve context → Propose → Authorize → Execute → Verify
```

- Understand: interpret request and operational context.
- Resolve: identify location, department, entity and required permissions.
- Propose: present a structured reviewable action and relevant evidence.
- Authorize: obtain appropriate human or policy-based approval.
- Execute: submit through authorized operational services.
- Verify: track acknowledgment, actual execution result and audit history.

Illustrative interaction (not a real or submitted action):

```text
QM OPERATIONAL ASSISTANT               Simulation · Logistics
User: Check Bar 6 and prepare a replenishment request.
QM: I've identified Bar 6. A replenishment request can be
    prepared for the responsible logistics team.
┌──────────────────────────────────────────────────────┐
│ PROPOSED ACTION                                      │
│ Action: Stock replenishment                          │
│ Location: Bar 6                                     │
│ Environment: Simulation only                        │
│ Approval: Required                                  │
│ Status: Pending review                              │
│ [Cancel]                         [Approve proposal] │
└──────────────────────────────────────────────────────┘
```

An approval is not proof of execution. A submitted action is not proof of completion. Acknowledgment, execution, failure, cancellation, timeout, retry and verified outcome require distinct states. Prevent duplicate submission and enforce existing policies for high-impact actions.

### 3.9 Post-event reporting (`/consola/raport`, alternate deployment)

Observed strengths: explicit simulated-data disclosure, printable/PDF-ready output, local summary fallback, attendance peaks, incident and response metrics, revenue breakdown. The English report contained a Romanian executive summary. The numeric revenue KPI displayed RON 2,092,777 from 84,656 simulated payments; the narrative displayed RON 2,093,521 from 84,687 payments. Different capture times may explain this. The AI fallback described missing keys or failed figure validation. Several response metrics displayed `n/a`.

| Finding | Recommendation | Priority |
|---|---|---|
| Mixed-language narrative | Localize generated and fallback content | P2 |
| KPI/narrative discrepancy | Frozen dataset for the report and summary | P1 |
| Implementation-oriented AI error | User-friendly fallback; technical diagnostics in authorized admin logs | P2 |
| Facts and recommendations mixed | Separate observations, interpretations and recommendations | P2 |
| `n/a` metrics | Clarify unavailable, missing or not applicable | P2 |

The report should become a learning system that informs future event preparation without presenting recommendations as established facts. Verify whether the primary deployment shares these behaviors.

---

## 4. Optimized information architecture

### 4.1 Proposed navigation

Reorganize the 33 existing destinations around user objectives, without deleting their business functionality. The proposed structure contains conceptual destinations that may reuse existing views rather than require new routes; verify ownership, naming, permissions and overlaps before implementation.

```text
SCENA
├── Event selector / workspace context
├── Command Center
│   ├── Event Control
│   ├── Action Center (Ce arde azi / Signals)
│   ├── Messages
│   ├── Incidents
│   └── Decisions
├── Operations
│   ├── Festival map (existing map experience)
│   ├── Regie (clarify responsibility)
│   ├── Program / Line-up
│   ├── Logistics
│   └── Gate operations
├── People & Access
│   ├── Organizational structure
│   ├── Personnel
│   ├── Team workspace
│   ├── Accreditations
│   └── QR codes
├── Business & Finance
│   ├── Finance
│   ├── Revenue
│   ├── Partners
│   └── Reports
├── Fan Experience & Media
│   ├── Studio
│   ├── Clips
│   ├── The Loop
│   ├── Frontrow
│   ├── Artist messages
│   ├── Recommendations
│   └── Support
├── Intelligence
│   ├── QM Assistant (contextual access retained)
│   ├── Operational intelligence / The Brain
│   └── QM activity log
├── Governance
│   ├── Legal
│   └── Anti-fraud
└── Administration
    ├── Events
    ├── Integrations
    ├── Launch configuration
    └── Start / onboarding
```

Keep the existing event selector available globally. Preserve direct URLs, existing query parameters, breadcrumbs and search aliases. Use collapsible groups and role-relevant defaults. Do not equate role-aware navigation with access control; permissions must remain server-enforced. Validate whether Regie, Team, Start, The Brain and other branded destinations already have distinct purposes before changing them.

### 4.2 Role-based workspaces

| Role | Proposed default landing page | Primary responsibilities |
|---|---|---|
| Owner | Command Center | Entire ecosystem |
| Event Director | Event Control | Live operational oversight |
| Department Director | Department workspace | Personnel, resources, decisions |
| Zone Manager | Selected zone | Local activity and incidents |
| Security Coordinator | Security operations | Incident and personnel coordination |
| Logistics Manager | Logistics workspace | Inventory, resources, assignments |
| Finance Manager | Business & Finance | Contracts, expenses, revenue |
| Content Manager | Fan Experience & Media | Campaigns, content and moderation |
| Field Employee | My Tasks | Assignments, communication and reporting |

These roles and landing pages are proposed experience profiles, not an assertion that the underlying RBAC model contains these exact roles. Map them to existing identities and authorization rules. Shared components and services should underpin each workspace.

### 4.3 Ecosystem cohesion

Use an explicit shared operational context (event, role, department, location, environment, time and data freshness). Carry authorized context across deep links, search, QM and inspectors. Retain the command palette; consider entity search and pinned destinations after validating workflow demand. Notifications should distinguish urgency, ownership, unread messages and actionable approvals. Preferences may govern panel density, favored map layers and navigation, but must never override safety policies. Onboarding should explain the current event, mode and first meaningful action rather than enumerate all modules. Use contextual help and descriptive labels for branded or specialist features.

---

## 5. Screen redesign specifications

All wireframes are structural concepts; they are not screenshots, finalized visual designs or implemented features. Values are illustrative and may combine different demo snapshots. Preserve existing brand assets and actual operational behavior.

### 5.1 Desktop Event Control

```text
┌───────────────────────────────────────────────────────────────────────────────────┐
│ SCENA   [Beach, Please! ▾] [SIMULATION] 21:10 · Day 2   Connected   [Emergency]  │
├──────────────────────┬────────────────────────────────────────────────────────────┤
│ WORKSPACE            │ Event Control · Whole event · Operational overview        │
│ Command Center       ├─────────────┬───────────────┬──────────────┬───────────────┤
│ Operations           │ Inside      │ Highest       │ Open         │ On duty       │
│ People & Access      │ 76,320      │ occupancy 81% │ incidents 12 │ 135           │
│ Business & Finance  ├─────────────┴───────────────┴──────────────┴───────────────┤
│ Fan Experience       │ FESTIVAL DIGITAL TWIN                 │ ACTION CENTER     │
│ Intelligence        │ [Layers] [2D/3D] [Overview] [Fullscreen]│ [View all]        │
│ Governance          │                                        │                   │
│ Administration      │ ┌─────────┐       ┌──────────────┐      │ Low stock · Bar 6 │
│                      │ │Main     │       │Nibiru Arena  │      │ Logistics         │
│                      │ │Stage    │       │81%          │      │ Review required   │
│                      │ └─────────┘       └──────────────┘      │                   │
│                      │        Map geometry illustrative       │ Personnel tasks   │
│                      │ ┌─────────┐       ┌──────────────┐      │ 5 outstanding     │
│                      │ │Essence  │       │Food Corner   │      │                   │
│                      │ └─────────┘       └──────────────┘      │ Legal review      │
│                      │                                        │ [QM · Ask/action] │
│                      ├────────────────────────────────────────┴───────────────────┤
│                      │ OPERATIONAL TIMELINE   [Play] [1×] [10×] [60×] [Present]  │
│                      │ Main Stage   ████████████│██████████                       │
│                      │ Essence      ████████████│████████████                     │
│                      │ Nibiru       ████████████│████████████                     │
└──────────────────────┴────────────────────────────────────────────────────────────┘
```

| Component | Recommended behavior |
|---|---|
| Global header | Persistent event, role, environment, selected scope, clock and connectivity context; safety-critical access remains available. |
| Sidebar | Collapsible role-aware navigation; suggested expanded width 220–260 px; keyboard access and clear active states. |
| KPI strip | Up to five primary operational metrics by default; each includes scope and freshness. |
| Map | Central workspace, majority of available content width, retains 2D and 3D options. |
| Action Center | Prioritized alerts, approvals and contextual next actions; distinguish emergency and routine work. |
| Timeline | Expandable bottom panel, persistent temporal context even when collapsed. |
| QM | Context-aware drawer or existing voice interaction; proposal states are explicit. |
| Entity inspector | Reuse a consistent contextual panel rather than adding competing panels. |

Primary actions: inspect actionable issues and spatial context; navigate to the correct affected entity. Secondary actions: choose layers, change scope, investigate historical activity, adjust display settings. Advanced options remain available but are progressively disclosed. Maintain keyboard focus when panels open/close and preserve context when returning from linked records.

### 5.2 Selected-location inspector

```text
Nibiru Arena · Sector                       [Parent / Close]
[Overview]   [People]   [Resources]   [Activity]

Overview
  Occupancy         80%    Staff on duty        30
  [████████████████░░░░]   Open issues           0
  Data source · Scope · Snapshot time

People (alternative tab)
  Security 5 · Bars & beverages 4 · Production 2
  Stage management 2 · Other departments 17
  [Department filter] [Open authorized personnel record]

Resources (alternative tab)
  Suppliers and contracts: 8 suppliers
  Inventory locations: 2
  Financial detail follows permissions.

Activity (alternative tab)
  Location-specific incidents, assignments and decisions
```

The 80%, 30 staff and zero open issues are examples from the observed selected-sector state. Do not hardcode them. The 17-person remainder is illustrative aggregation of the reported 30-person total. Individual lists, contracts, invoices and inventory remain accessible as appropriate; they need not all expand at once. For sectors, stages, bars, gates, people and resources, show only relevant tabs. Support back navigation, clear selection, scope preservation, accessible tabs, loading and missing-data states. Ensure critical alerts remain visible or discoverable while the inspector is open.

### 5.3 Mobile and tablet

Mobile should be a role-relevant operational workspace, not a squeezed owner dashboard.

```text
┌──────────────────────────────┐
│ SCENA        [SIMULATION]    │
│ Beach, Please! · Logistics   │
│ Connected                    │
│ My workspace                 │
│ ┌───────────┐ ┌────────────┐ │
│ │ My tasks  │ │ Attention  │ │
│ │     5     │ │     2      │ │
│ └───────────┘ └────────────┘ │
│ Next action                  │
│ ┌──────────────────────────┐ │
│ │ IMPORTANT                │ │
│ │ Review Bar 6 inventory   │ │
│ │ Estimated stock: 15%     │ │
│ │ Assigned: Logistics team │ │
│ │ [Open assignment]        │ │
│ └──────────────────────────┘ │
│ Quick actions                │
│ [Report issue] [Open map]    │
│ [QM · Hold to speak]         │
│ Home  Tasks  Map  Messages   │
└──────────────────────────────┘
```

Illustrative tasks and counts only. Proposed tablet approach: retain map and contextual information in a split layout where room permits; otherwise switch to a drawer or full-screen inspector. Mobile field users prioritize assignment acknowledgment, communication, authorized reporting and relevant map access. Use accessible touch targets, readable text outdoors, clear connectivity and retry states. Critical context should remain visible without relying on hover. Do not implement new mobile routes if the existing team workspace can be adapted. Test 390, 768, 1024, 1440 and 1920 px widths; validate narrower viewport reflow and actual device behavior as needed.

### 5.4 Interface states and feedback requirements

| State | Expected behavior |
|---|---|
| Loading | Retain known context; mark pending values rather than substituting zero. |
| Empty | Explain whether no records exist or a filter excludes them; offer relevant next action. |
| Error | Describe what failed, impact and safe recovery; preserve entered work when possible. |
| Success | Confirm actual service result, entity, scope and outcome. |
| Disabled | Explain why the action is unavailable, e.g. read-only replay or missing permission. |
| Offline / reconnecting | Show last successful synchronization and stale state; avoid false completion. |
| Long-running | Separate queued, submitted, acknowledged and completed; show progress only when known. |
| Focus / hover | Visible keyboard focus; critical content not hover-only. |
| Cancel / retry | Follow approved policies; prevent duplicate operational mutations. |
| Partial or missing coverage | Distinguish unavailable, estimated and observed data. |

These are validation and design requirements, not findings that the existing UI lacks all such states.

---

## 6. User journeys and workflow engineering

### 6.1 First-time user simulation

Hypothetical expert walkthrough; not actual participant behavior or measured timings.

| Time after opening | Potential current experience | Desired experience |
|---|---|---|
| 5 seconds | Recognizes a complex festival management application | Understands event, role, mode and operational status |
| 15 seconds | Interprets numerous metrics and controls | Understands what needs immediate attention |
| 30 seconds | Searches navigation or explores map | Opens relevant task or location |
| 1 minute | Learns relationships between modules | Completes meaningful first action |
| 5 minutes | May require explanations of terminology | Works independently within assigned permissions |

Returning users need continuity: remembered permitted scope and views, exact record links, predictable navigation, actionable unread messages and context preservation. Power users need retained shortcuts, timeline, detailed maps, advanced filters, direct links and configurable density, without advanced controls dominating the default interface.

### 6.2 Workflow comparisons

Current paths describe exposed affordances and apparent relationships, not verified end-to-end clicks. Proposed paths target one to three meaningful inspection interactions where feasible; necessary approvals and confirmations are excluded and must not be removed to achieve a click target.

| Workflow / user objective | Current exposed path | Proposed optimized path | Risk / recovery |
|---|---|---|---|
| Inspect overcrowding | Map → sector → occupancy/details | Occupancy alert → contextual sector inspector | Check scope, freshness and location coverage; if stale, clearly warn. |
| Review low inventory | Intelligence alert → map or logistics module | Alert → inventory inspector → proposed replenishment | Validate stock definition and quantities; show approvals and fulfillment. |
| Resolve overdue assignment | Signal → logistics module → locate task | Grouped alert → exact assignment record | Preserve each assignee's status; handle missing or reassigned task. |
| Find personnel | Map → sector → department → personnel | Sector inspector → People → department filter | Distinguish on-duty, assigned and observed location; permission-aware. |
| Review AI decision | Activity entry → decision reference | Unified decision card with evidence and current status | Distinguish proposal from execution; show failure and audit trail. |
| Investigate historical incident | Timeline → selected moment → relevant data | Incident record → replay at incident time | Read-only historical view; explicit authorized simulation transition. |
| Review legal inconsistency | Signal → Legal | Signal → exact conflicting clauses and event context | Preserve original documents and event scope; human review required. |
| Analyze event performance | Navigate to Reports → interpret metrics | Event closeout workspace → findings and lessons | Freeze report snapshot; distinguish actual figures and recommendations. |

Expected benefits: reduced navigation, faster context recovery, less repeated configuration, more precise entity selection, clearer ownership and safer execution. Verify these against real tasks and baseline measurements.

### 6.3 Illustrative inventory workflow

```text
Inventory alert detected (Bar 6 · 15% remaining)
                   ↓
Open contextual inspector (source, scope, freshness)
                   ↓
Review replenishment proposal (QM or manual preparation)
                   ↓
Authorized approval (confirm scope and quantities)
                   ↓
Track fulfillment (acknowledged → delivered → verified)
```

Do not equate submitting a request with stock being delivered. Handle rejected approvals, outdated stock estimates, duplicate requests, unavailable items, missing permissions, temporary connectivity failures and ambiguous locations using verified existing business processes.

---

## 7. Design system recommendations

The rendered visual design has not been inspected. The following tokens and layout patterns are recommendations, not measured current styles. Audit existing SCENA tokens first and preserve the brand. Adopt reusable components rather than introducing unnecessary variants.

### 7.1 Typography

| Token | Suggested size | Purpose |
|---|---:|---|
| Display metric | 28–36 px | Primary operational metrics |
| Page title | 24–28 px | Main screen title |
| Section title | 18–20 px | Functional groups |
| Card title | 14–16 px | Component hierarchy |
| Body | 14 px | Standard content |
| Secondary | 12–13 px | Metadata (validate readability) |
| Critical alerts | 14–16 px | Important operational information |

Use tabular numerals for dynamic time, occupancy, counts and financial values. Respect text resizing and zoom. Define consistent weights, line heights and label hierarchy.

### 7.2 Semantic colors

| Semantic role | Proposed reference | Meaning |
|---|---|---|
| Primary action | `#2563EB` | Standard interaction and navigation |
| Operational / success | `#16A34A` | Confirmed healthy or completed state |
| Warning | `#D97706` | Attention required |
| Critical | `#DC2626` | Emergency or serious failure |
| AI / forecast | `#7C3AED` | Predictions and intelligence proposals |
| Neutral | `#64748B` | Secondary information or inactive states |

These swatches are starting references only. Verify against existing light/dark themes and contrast requirements; choose accessible foreground/background pairs. Never communicate severity or operational state exclusively through color. Preserve distinguishable labels and icons.

### 7.3 Layout, spacing and interaction

Use a consistent spacing scale of 4, 8, 12, 16, 24, 32 and 48 px. Standardize radius, borders, density, alignment and layout grid after inspecting the current design system. Preserve compact power-user modes where appropriate. Avoid decorative animation in critical operational workflows; respect reduced-motion preferences. Avoid unpredictable reordering during real-time refreshes and preserve focus/selection. Standardize primary, secondary, destructive and disabled control variants.

### 7.4 Shared component contract

| Component | Required behavior |
|---|---|
| OperationalCard | Metric definition, scope, timestamp and source |
| StatusIndicator | Severity, label, icon and freshness |
| EntityInspector | Consistent detail views for map and operational entities |
| ActionCard | Proposal, owner, permission and current state |
| AlertGroup | Parent issue with individual child records |
| DataTable | Search/filter/sort/pagination as appropriate; accessible navigation |
| ModeIndicator | Explicit environment and temporal context |
| ConfirmationDialog | Scope, impact, authorization and approved safeguards |
| QMAssistant | Context, proposal review and verified feedback |
| EmptyState | Explanation and meaningful next action |
| ConnectivityBanner | Disconnected, reconnecting and stale-data states |
| ActivityTimeline | Chronological actions with source and lifecycle |

Component names are illustrative: reuse existing components where possible. Validate shared patterns for inputs, navigation, drawers, modals, status labels, tooltips and focus management. Use WCAG 2.2 AA as an accessibility target, not a compliance claim.

---

## 8. Feature classification

| Category | Components / recommendations | Reason |
|---|---|---|
| KEEP | Digital twin, command palette, event selector, language switcher, map breadcrumbs, timeline, decision references, simulation disclosure | Established useful affordances and context. |
| IMPROVE | Operational intelligence, QM, alerts, map layers, forecasts, reports, entity search | Increase trust, actionability and precision. |
| SIMPLIFY | Header commands, inspector content, timeline terminology, default dashboard density | Reduce interpretation burden without reducing capability. |
| RELOCATE | Logistics, events, legal governance, cinematic tour, rendering settings | Match user objectives and frequency of use. |
| MERGE | Related assignment alerts, verified duplicate controls, overlapping contextual information | Reduce duplication while retaining individual records. |
| HIDE | Advanced controls and administrative functionality when irrelevant | Progressive disclosure and role-aware defaults. |
| REMOVE | Confirmed duplicate labels, duplicate deadline text and redundant interface controls only | Eliminate repetition without deleting underlying functions. |
| ADD | Role-aware workspaces, snapshot metadata, contextual Action Center, freshness, structured AI action lifecycle | Address specific context and execution-trust gaps. |

No underlying business functionality should be removed without explicit approval. A proposed ADD may already exist in some form: verify before creating new architecture.

---

## 9. Prioritized implementation roadmap

Priority definitions: P0 = critical safety or release-blocking validation; P1 = substantial confusion, inefficiency or risk; P2 = meaningful consistency/usability improvement; P3 = minor polish; P4 = optional enhancement requiring further validation. No P3/P4 tasks were prioritized in the original 22-task backlog.

| Phase | Objective | Scope | Complexity / risk |
|---|---|---|---|
| 1 | Operational trust and safety | Telemetry consistency, simulation isolation, emergency authorization, context and status | Medium–high; safety and data architecture |
| 2 | Navigation and workflow optimization | Module organization, alert grouping, exact deep links and inspectors | Medium–high; route and entity compatibility |
| 3 | Command Center and design system | Workspace layout, map controls, time states, localization, shared components and report snapshots | Medium–high; cross-screen regressions |
| 4 | Role-aware experience and QM | Specialized workspaces, AI proposal lifecycle, field-first mobile, entity search | High; permission and integration risk |
| 5 | Validation and refinement | Accessibility, degraded network testing, usability, performance and regression | Release gate; depends on stabilized implementation |

Do not begin with a superficial visual redesign. Validate operational semantics, safety and data consistency first. Implement incremental changes in dependency order, preserving compatibility. Complexity is qualitative and must be refined after repository discovery; no engineering duration has been measured.

---

## 10. Engineering-ready task backlog

The following 22 tasks preserve the original audit backlog. They are recommendations awaiting verification and approval, not instructions to execute immediately. S = small, M = medium, L = large estimated complexity. Confidence refers to the strength of the recommendation, not proof of an existing defect. P0 items are validation gates. Each task must be mapped to actual files, routes, APIs and tests during repository discovery.
