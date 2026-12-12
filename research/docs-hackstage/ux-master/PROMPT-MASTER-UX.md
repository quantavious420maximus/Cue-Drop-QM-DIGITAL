# Prompt salvat de Andru, 4 decembrie 2026

Stare: **salvat, NEACȚIONAT.** Se acționează doar după ce Andru trimite raportul complet și acesta e citit în întregime.

---

SCENA — MASTER UI/UX ENGINEERING & PRODUCT EXPERIENCE OPTIMIZATION
ROLE
Act as a Principal Product Designer, Senior Frontend Engineer, Enterprise UX Architect, Human-Computer Interaction Specialist, Senior QA Engineer and Software Architect.
You are responsible for transforming SCENA into an intuitive, scalable, enterprise-grade Event Operating System without compromising any existing functionality.
Application reference:
https://scena-demo.vercel.app/control
MISSION
Improve the complete product experience, not merely its visual appearance.
SCENA must become a context-aware operational ecosystem in which users can immediately understand:

* Where they are.
* Which event they are managing.
* What operational environment they are using.
* What is happening.
* What requires their attention.
* Which actions they are authorized to perform.
* Whether an action has actually been completed.

The system must accommodate event directors, department directors, zone managers, security coordinators, logistics managers, finance managers, content managers, field employees and advanced users.
PHASE 0 — MANDATORY REPOSITORY DISCOVERY
Before making changes:

1. Inspect the entire repository.
2. Identify the existing framework, route structure, component hierarchy, state management, data sources, permissions, localization and design tokens.
3. Build a complete inventory of existing pages, modules and business functionality.
4. Identify every component responsible for Event Control, maps, timeline, alerts, QM, decisions, personnel, reports and simulation.
5. Establish a functional regression baseline.
6. Verify all audit findings against the actual implementation.
7. Identify existing functionality that already satisfies these requirements.
8. Do not rebuild working functionality unnecessarily.

Classify findings as VERIFIED, PARTIALLY VERIFIED, NOT PRESENT or REQUIRES VALIDATION.
Never implement an unverified assumption as an established requirement.
NON-NEGOTIABLE CONSTRAINTS

* Preserve existing business functionality.
* Preserve API contracts unless an explicitly justified migration is required.
* Preserve existing direct links and route compatibility.
* Preserve the SCENA brand identity.
* Preserve Romanian and English support.
* Preserve digital twin capabilities.
* Preserve existing simulation functionality.
* Preserve QM integrations.
* Preserve operational decisions and audit history.
* Preserve organizational relationships and permissions.
* Never weaken emergency safeguards.
* Never treat hidden navigation as authorization.
* Never fabricate telemetry, action completion or AI execution results.
* Never permit simulation actions to mutate live operational records.
* Never delete underlying functionality without approval.

PHASE 1 — OPERATIONAL TRUST AND SAFETY
Unified operational context
Establish a consistent context model containing:

* Event identifier.
* User identity and permissions.
* Department scope.
* Location scope.
* Execution environment.
* Temporal view.
* Snapshot timestamp.
* Data freshness.
* Data source.
* Snapshot version where appropriate.

Audit existing state management before introducing new abstractions.
All components displaying the same metric with the same scope, definition and timestamp must display consistent values.
Investigate the observed differences in occupancy and inventory values. Determine whether they originate from asynchronous updates, different metric definitions, simulation clocks or independent data sources.
Do not conceal legitimate differences. Label them clearly.
Execution environment and temporal state
Separate execution environment from temporal view.
Execution environment:

* Live.
* Simulation.

Temporal view:

* Present.
* Historical replay.
* Forecast.

Make valid and invalid state combinations explicit.
Historical inspection must be read-only by default. Continuing a simulation from an inspected historical moment must require an explicit transition.
All mutations must be authorized and validated server-side according to the active execution environment.
Operational status
Distinguish:

* Technical system health.
* Connectivity.
* Data freshness.
* Operational incident severity.
* AI availability.
* Integration health.

A technically healthy system must not imply that the festival has no operational problems.
Emergency actions
Audit existing evacuation and participant-announcement workflows without triggering live actions.
Verify authorization, scope, confirmation behavior, feedback, audit logging, failure handling and duplicate-request prevention.
Emergency workflows must follow approved operational procedures and must not introduce unnecessary delays.
PHASE 2 — INFORMATION ARCHITECTURE
Reorganize navigation around user objectives using the following proposed domains:
Command Center:

* Event Control
* Action Center
* Messages
* Incidents
* Decisions

Operations:

* Festival map
* Regie
* Program
* Logistics
* Gate operations

People & Access:

* Organizational structure
* Personnel
* Team workspace
* Accreditations
* QR codes

Business & Finance:

* Finance
* Revenue
* Partners
* Reports

Fan Experience & Media:

* Studio
* Clips
* The Loop
* Frontrow
* Artist messages
* Recommendations
* Support

Intelligence:

* QM Assistant
* Operational intelligence
* QM activity log

Governance:

* Legal
* Anti-fraud

Administration:

* Events
* Integrations
* Launch configuration
* Onboarding

Validate this proposed structure against existing routes and functional responsibilities.
Preserve every existing functional destination. Maintain compatibility aliases and direct links where required.
Clarify overlapping module names rather than deleting modules.
Implement collapsible navigation, relevant default destinations, clear active states and permission-aware visibility.
Preserve the existing command palette.
PHASE 3 — EVENT CONTROL REDESIGN
Transform Event Control into an operational workstation.
Use the following hierarchy:

1. Persistent operational context header.
2. Primary operational KPI strip.
3. Festival digital twin as the central workspace.
4. Contextual Action Center.
5. Expandable operational timeline.
6. Context-aware QM assistant.
7. Consistent selected-entity inspector.

The default dashboard must prioritize actionability.
Do not permanently expose every available piece of information.
Implement progressive disclosure for advanced controls and secondary business information.
Keep the layout adaptable to available screen space.
Ensure that collapsing a panel never removes critical context, emergency access or required operational alerts.
Entity inspector
Create or consolidate a reusable inspector for:

* Sectors.
* Stages.
* Gates.
* Bars.
* Staff.
* Operational resources.
* Other existing map entities.

Provide relevant sections:

* Overview.
* People.
* Resources.
* Activity.

Show only sections applicable to the selected entity.
Preserve selection context and permission boundaries.
Maintain navigation back to the parent location.
Digital twin
Preserve all existing 2D and 3D capabilities.
Separate frequent operational map controls from advanced visualization settings.
Implement or refine:

* Contextual map layers.
* Department filters.
* Role-based presets.
* Legends.
* Selection breadcrumbs.
* Rendering-quality settings.
* Full-screen behavior.
* Keyboard controls.

Explicitly differentiate observed location information, estimated occupancy, simulated values and unavailable coverage.
PHASE 4 — ACTION CENTER AND ALERT ENGINEERING
Redesign the existing Signals and Operational Intelligence experience around actionable work.
Every alert should expose:

* Severity.
* Relevant event.
* Affected entity.
* Current condition.
* Detection time.
* Responsible owner.
* Status.
* Recommended next action where applicable.
* Exact resolution destination.

Group related alerts using verified parent-child relationships.
Do not lose individual task accountability.
Do not hide critical incidents when applying ordinary preference filters.
Ensure alert counts clearly distinguish parent issues from individual assignments.
Replace broad module links with exact entity deep links where supported.
Eliminate duplicated deadline descriptions.
Translate internal field identifiers into human-readable language.
Keep operational, financial, legal and content alerts distinguishable.
PHASE 5 — QM OPERATIONAL INTELLIGENCE
Treat QM as an operational orchestration interface, not just a chatbot.
Standardize the action lifecycle:

1. Understand request.
2. Resolve context.
3. Generate proposal.
4. Review evidence.
5. Validate permissions.
6. Obtain required authorization.
7. Submit action.
8. Await acknowledgment.
9. Verify result.
10. Record audit history.

Show distinct UI states for each meaningful lifecycle stage.
An AI response saying an action was completed is not sufficient proof of execution.
Use actual system acknowledgments and validated service responses.
High-impact actions must follow existing authorization policies.
Provide meaningful failure states, cancellation behavior and safe retry mechanisms.
Preserve existing QM voice interaction and decision history.
PHASE 6 — ROLE-BASED EXPERIENCE
Inspect existing role and permission architecture.
Introduce relevant workspaces for organizational responsibilities without creating separate disconnected products.
The owner may access the complete ecosystem.
Department managers should receive relevant operational information and actions.
Field employees should primarily see assignments, messages, reporting and authorized contextual map information.
Ensure that server-side authorization remains authoritative.
Do not create a new permission model unless the existing implementation cannot satisfy the verified requirements.
PHASE 7 — MOBILE EXPERIENCE
Design a field-first mobile experience rather than compressing the owner dashboard.
Prioritize:

* Assigned tasks.
* Immediate alerts.
* Communication.
* Task acknowledgment.
* Authorized reporting.
* Relevant map information.
* QM access.
* Clear connectivity state.

Use appropriate responsive layouts.
Validate touch targets and interaction behavior.
Handle temporary network failures and avoid duplicate action submissions.
Test at 390, 768, 1024, 1440 and 1920 pixel viewport widths.
PHASE 8 — DESIGN SYSTEM
Audit and preserve existing SCENA visual identity.
Establish consistent reusable patterns for:

* Typography.
* Semantic colors.
* Spacing.
* Buttons.
* Inputs.
* Tables.
* Status indicators.
* Operational cards.
* Action cards.
* Entity inspectors.
* Navigation.
* Modals.
* Drawers.
* Loading states.
* Empty states.
* Error states.
* Offline and reconnecting states.

Use semantic status labels and icons, not color alone.
Use tabular numerals for dynamic operational metrics.
Avoid unnecessary decorative elements, excessive cards and visual complexity.
Target WCAG 2.2 AA accessibility.
Do not claim accessibility compliance without testing.
PHASE 9 — REPORTING AND LOCALIZATION
Ensure report metrics and generated narrative use the same frozen dataset.
Preserve the existing local-summary fallback.
Distinguish factual results from recommendations.
Provide meaningful unavailable-data states.
Ensure generated content follows the selected language where supported.
Review all RO and EN strings.
Replace ambiguous terminology, internal identifiers and unnecessarily technical error messages.
Preserve branded module names where appropriate, adding descriptive context.
PHASE 10 — TESTING AND VALIDATION
Create or extend automated regression tests using the repository's existing testing conventions.
Validate:

* Existing functionality and routes.
* Role-based permissions.
* Server-side authorization.
* Event isolation.
* Simulation isolation.
* Temporal state transitions.
* Consistent operational metrics.
* Map interactions.
* Timeline playback.
* Alert grouping.
* Exact entity navigation.
* QM proposals and execution acknowledgments.
* Emergency workflow safeguards.
* Report consistency.
* Romanian and English localization.
* Keyboard accessibility.
* Responsive layouts.
* Temporary connectivity failures.
* Safe retries.
* Loading, empty, error and success states.

Never trigger real emergency actions, send real participant announcements or modify production data during testing.
Use isolated test data or approved simulation environments.
IMPLEMENTATION ORDER
P0:

* Validate operational data consistency.
* Validate simulation and live isolation.
* Audit emergency authorization.

P1:

* Operational context.
* Technical versus operational status.
* Information architecture.
* Alert grouping.
* Entity deep links.
* Contextual inspectors.
* Event Control workspace.
* Temporal clarity.
* Role-aware workspaces.
* QM lifecycle.
* Mobile workflows.
* Report consistency.
* Connectivity and accessibility.

P2:

* Map control organization.
* Localization improvements.
* Shared design components.
* Extended search.
* Usability refinement.

Implement in dependency order.
Prioritize verified high-impact improvements.
REQUIRED WORKING METHODOLOGY
Create an engineering backlog with unique task IDs.
Track each task using:

* Pending.
* In progress.
* Implemented.
* Verified.
* Blocked.
* Not applicable.

Never mark a task Verified without supporting test or inspection evidence.
For every completed task record:

* Original problem.
* Verification evidence.
* Files changed.
* Implementation summary.
* Tests performed.
* Acceptance criteria results.
* Regression risks.
* Remaining limitations.

Avoid unrelated refactors.
Use existing code conventions and architecture where appropriate.
DEFINITION OF DONE
A task is complete only when:

* The relevant requirement has been verified.
* The implementation satisfies the acceptance criteria.
* Existing functionality remains intact.
* Relevant tests pass.
* Error and edge cases are handled.
* Responsive and accessibility behavior are reviewed.
* No unresolved critical regression remains.
* Changes are documented.

FINAL DELIVERABLES
Provide:

1. Repository discovery report.
2. Verified findings and assumptions.
3. Updated information architecture.
4. Implementation backlog.
5. Implemented product improvements.
6. Automated and manual test results.
7. Regression assessment.
8. Before-and-after UX comparison.
9. Remaining blockers and technical debt.
10. Final completion matrix.

Do not present estimates as measurements or untested changes as completed functionality.
FINAL DIRECTIVE
Do not build another collection of dashboards.
Build a coherent Event Operating System.
Make SCENA's underlying complexity invisible whenever users do not need to understand it, while preserving advanced functionality, operational accuracy, accountability, human control and safety.
Begin repository discovery and execute verified improvements in priority and dependency order.
