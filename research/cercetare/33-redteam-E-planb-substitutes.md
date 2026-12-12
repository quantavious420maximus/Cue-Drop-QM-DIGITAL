# 33 - Red team E: PLAN B, substitutes hunt and the uncomfortable question

Date: 2026-11-25. Role: red team, tasked to disprove the concept. Scope: what already exists (platform behaviour, real option menus, refund protection, the organiser's own platform, AI help desks).

Method and limits
- Tools: web search and a fetch tool that summarises pages. 22 of the 25 allowed searches were used (list in section 9).
- Check levels used below: AO = I opened the page through the summarising fetch (exact figures may be off). AO-JSON = opened through the help centre's public JSON endpoint because the HTML page was blocked. SN = seen only in a search summary, not opened. Notes = taken from an earlier file in this folder, not re-verified today.
- Everything is paraphrased. Button names are given as labels.
- I did not read any account-only screen. The account portal (account.beach-please.ro) is a JavaScript app that earlier agents could not read either, so what the vendor has already built inside it in 2026 is unknown.
- Classification rule for "covers a single act change": yes = the page gives a remedy or a request route for one act or the line-up changing while the event goes on; no = expressly excluded, or the buyer is only told to write to the organiser; not stated = page silent or not opened.

## 0. Bottom line

- As a standalone product PLAN B is refuted. In every documented case I found (eight festivals plus Beach, Please! 2026) the remedy ran through the ticketing partner's account or support form, through e-mail, through an access-control rule, or through a generic form builder. No case used a dedicated remedy tool.
- The claim page and the daily-mode assistant are commodity. The data the concept needs (tickets, gate scans) sits with the ticketing vendor.
- One piece survives as a module of the group's own ticketing platform: an organiser-side offer builder that defines an incident offer by ticket type, day and scan status, shows headcount and worst-case cost before the announcement, and produces reconciled lists. No page I opened ships that combination.
- Verdict: build_as_module. Conditions that would move it either way are in section 6.

## 1. What ticketing platforms already do when an event changes

| Platform | Page read | Level | What the buyer sees | Single act change | How close |
|---|---|---|---|---|---|
| Ticketmaster (US help centre) | eligibility article 9672063923345; "How do I request a refund" 9672441081105; cancelled-event article 9784845658641. API timestamps 2026-11-25 | AO, AO-JSON | Cancelled: automatic refund. Rescheduled, postponed, moved: a Request Refund button on the order in the account, only if the Event Organizer approves and while its refund window is open. Whole order only, no partial refund. Transfer or Sell may appear. No credit or exchange on the current pages (exchange article: organiser policy, mostly theatre series). | yes, at the organiser's discretion. The eligibility article says: "Refunds for lineup or act changes are determined by the Event Organizer". The standard purchase policy excludes a default right (SN). | covers a part |
| DICE | "When are you entitled to a refund?" (updated 2026-02-12); "Refund Protection" (updated 2026-10-01) | AO-JSON | Cancelled: automatic full refund. Rescheduled: web form at dice.fm/refund. Changes made by the organiser, named as cancellation, postponement and headliner or venue changes, go to the same form. Alternatives: Wait List, send to a friend. Organiser decides. | yes for a headliner change (web form); wider line-up changes not mentioned | covers a part |
| Eventbrite | "Request a refund" (edited 2026-07-16); "Set up attendee self-service ticket changes" (edited 2026-05-28); "Set and manage your refund policy" (in search JSON, updated 2026-11-19); features page | AO-JSON, AO | Tickets, order, Request a refund, shown only if the organiser allows refund requests. Requests that meet the policy are approved automatically when the event balance covers them. Organisers can enable self-service changes to another ticket type, another date, or another of their events, limited to chosen ticket types. Checked-in tickets and started events are excluded. A credit-only refund option exists in the organiser app. | not stated | covers a part (closest mainstream match for refund plus change of date or event) |
| See Tickets | UK and US terms, help centre | not opened (403 three times) | SN only: the US terms are said to refund face value when the headline act is missing or the line-up is substantially changed, concerts only. | not stated | adjacent |
| AXS | US purchase agreement v6 (last updated 2023-09-06); help article on cancelled events (updated 2023-07-24) | AO, AO-JSON | Cancelled: automatic refund. Postponed or rescheduled: no refund unless the client offers one. Clients (venue, promoter) decide refund policies. No request button or menu described. | no. A change or cancellation of an opening act or guest artist gives no refund or exchange. | adjacent |
| Universe | terms; help centre search JSON (articles updated 2026-06 to 2026-11) | AO, AO-JSON | Host decides. Buyers are sent to the host. Host tools: per-ticket cancel or refund actions, partial refunds, reschedule steps, moving orders between timeslots, a cancellations and refunds report. No buyer request form. | not stated | adjacent |
| Howler | one event listing from December 2021; terms page 404 | AO (weak) | If the event is cancelled, rescheduled or curtailed, the buyer applies directly to Event Protect, when the event is covered by that insured programme. | not stated | adjacent |
| Weezevent | support articles | not opened (redirect loops) | SN only: help articles exist on legal obligations when an event is cancelled or changed and on refunding attendees; the organiser is framed as owing a refund if the show changes. | not stated | adjacent |
| Fever | terms of use 4.4 and merchant agreement 5.1(c); help article (edited 2026-10-16) | AO, AO-JSON | Tickets not refundable. After a postponement, venue change or other significant change (for a music festival, to the line-up) the customer may ask customer service for a voucher for a later date or credit, no later than the Monday after the event. Pro-rata rule for partial cancellation of a multi-day event on the organiser side. The help article says an e-mail explains the options. | yes (voucher or credit on request; "significant" undefined) | covers a part |
| Shotgun | "The event was cancelled or postponed"; "The event didn't match what was announced" (edited 2026-09) | AO-JSON | Cancelled or postponed: the organiser decides which options are offered. Line-up, time or venue changed and the event took place: message the organiser through the ticket. Otherwise a refund exists only if the ticket is resold. | no (contact the organiser) | adjacent |
| Eventim | UK and US terms | not opened (timeouts) | SN only: UK terms said to allow a face-value refund for cancellation, rescheduling or material change to the programme with notice within 28 days; US terms said to give nothing when an opening act or festival line-up changes. | not stated | adjacent |
| iaBilet | terms at pages.iabilet.ro (undated) | AO | Not automatic. Cancelled: e-mail the platform and contact the organiser; a cancellation tool at iabilet.ro/anulare if the organiser allows it, whole order only. Rescheduled: request within 7 days, only if the organiser accepts. Voucher valid 365 days as alternative; resale through a sister site; an insurance policy named Flex-EnGarde is mentioned. Organisers alone decide. | not stated (terms say announced artists are not guaranteed) | covers a part |
| bilete.ro | help page on returns | AO | Returnable under conditions when the event is cancelled, postponed, moved, or when an artist withdraws from the announced line-up. E-tickets: request by e-mail, refund within 14 working days. No account button. Some organisers handle returns themselves. | yes (by e-mail) | covers a part |
| Entertix | terms (undated) | AO | Cancelled by organiser: buyer can ask for the ticket value back, paid by the organiser or through the ticketing firm. Minor programme changes: no refund right. Major changes: the platform may inform buyers. No request channel described. | not stated | adjacent |

Other platforms opened (outside the assigned list, kept because they are closer)

| Platform | Page read | Level | What it does | How close |
|---|---|---|---|---|
| PuntoTicket (Chile) | customer notice of 1 March 2023; BioBioChile article of the same day | AO | After a headliner change at Lollapalooza Chile, holders of the Sunday day pass could, from 4 to 11 March, request a full refund in the refunds section of the site (registered buyer, logged in, bank form for debit purchases) or change the day inside the account under the e-ticket or purchases page. | covers a part. Closest real case of an in-account menu for one day's ticket type with a window. |
| Ticket Fairy | guide "Let buyers refund their own tickets"; feature page "Refunds, postponements and cancellations" | AO | Refund ticket button on the buyer's order page. The organiser agrees terms (full, percentage, minus a fixed amount, flat sum); when several are agreed the buyer chooses between them. Checked-in, transferred and free tickets and ticket types left off the list get no button. Postponement: refunds for everyone, earlier buyers only, or none. Activity log. An AI teammate toggles self-refunds and drafts announcements after approval; a buyer assistant shows refund choices. No per-day or per-act mechanism, no cost preview, no non-refund options. | covers a part |
| TicketSource | "Setting a Refund and Exchange Policy" (updated 14/08/2025) | AO | Refund requests in the My Bookings portal, accepted automatically or reviewed, with a cut-off; self-service exchange to another date or event. Per event. | covers a part |
| Humanitix | "Allow buyers to refund and cancel their orders and tickets" | AO | Self-service refunds from the Manage order link in the confirmation e-mail, within a period and at a percentage set by the host. | covers a part |
| Skiddle | "The lineup has changed, can I have a refund" (1 July 2026) | AO | Not entitled to a refund if the headliner changes or an advertised artist drops out. Pass the ticket on instead. | adjacent (explicit no) |

Reading of section 1
- Refund request in the account with an organiser-set window is standard (Ticketmaster, Eventbrite, Ticket Fairy, TicketSource, Humanitix).
- Choosing between options exists in pieces: several refund terms (Ticket Fairy), change to another date or event per ticket type (Eventbrite, TicketSource), refund or day change (PuntoTicket), voucher or credit (Fever, iaBilet).
- A single act dropping out is left to the organiser everywhere. Where a route exists it is a button the organiser switches on (Ticketmaster), a web form (DICE), customer service (Fever) or e-mail (bilete.ro).
- Not found on any opened page: eligibility by gate-scan status chosen by the organiser, a preview of headcount and cost before announcing, refund and non-refund options in one menu with one choice per ticket.
- Eventbrite and Ticket Fairy exclude checked-in tickets from self-service. The July 2026 Beach, Please! refund required having attended (digest L1). The built-in eligibility of those tools points the other way.

## 2. Festivals that offered a menu of options after a headliner dropped or a day was lost

| Case | What was offered | How holders claimed | Tool or partner | Level |
|---|---|---|---|---|
| Lollapalooza Chile 2023, Blink-182 out, Twenty One Pilots in (notice 1 March 2023) | Sunday day pass (General or Lolla Lounge): full refund including service charge, or change to Friday or Saturday. Window 4 to 11 March. | Refund: refunds section of the ticketing site, logged in as registered buyer, bank form for debit purchases. Day change: inside the account. | PuntoTicket | AO (PuntoTicket notice, BioBioChile). SN: requests from three-day pass holders were rejected; the consumer authority asked the producer for explanations. |
| BeachLife Festival 2024, last day stopped by wind on 5 May | Single-day Sunday: free Sunday pass for 2025, or 75% back if on site 11:00 to 17:00, or full refund if not arrived before the evacuation. Three-day: same structure with 25% and 33.33%. | Claim form on the festival site, built on Airtable. Open 30 days from 13 May 2024. Up to 10 days to answer. | Airtable form (generic) | AO (Patch, 2024-05-13). SN: wristband time stamps plus partly an honour system. The festival's own refund pages no longer show the text. |
| Lollapalooza Brasil 2023, Drake cancelled on the day (26 March) | Day-ticket holders for that date (three ticket types): keep the ticket and attend, or refund if the ticket was not used to enter that day. Purchase holder only. | Instructions were still to be published on the festival's ticket policy page. | not found | AO (DCI, 2023-03-26) |
| Electric Castle 2023, Romania, The Chemical Brothers cancelled on the day | All unused Friday tickets refunded after the festival. | E-mail to the festival contact address. No deadline given. | e-mail | AO (Euronews Romania, 2023-07-21) |
| Primavera Sound 2022, The Strokes cancelled 3 June | Day-ticket holders for 3 June could enter on 10 June at no charge. No refund. Weekend pass holders not included. | No claim: present the same ticket again. | access-control rule | AO (Catalan News, 2022-06-02) |
| Primavera Sound 2026, storm cancelled Thursday headliners (4 June) | Thursday day tickets refunded on request. Day tickets were 20 to 25% of about 70,000 attendees: 14,000 to 17,400 eligible people. | From the following Monday; tool and deadline not found. | not found | AO (Ara 2026-06-07; thefestivals.uk and Barcelona Secreta 2026-06-05). SN: full-pass holders refused, complaints on a consumer site. |
| Wireless Festival Middle East, Playboi Carti pulled out on the day (article dated 24 November, year not shown on the page) | 30% refund described as goodwill. | SN: returned automatically to the payment card through Ticketmaster within 5 to 10 working days, no request needed. | Ticketmaster (SN) | AO for the 30% (The Needle Drop); SN for the delivery (page blocked) |
| Festival X 2022, Australia, Megan Thee Stallion cancelled days before | Ticket concerns accepted until 17:00 on Friday 25 November 2022. Whether refunds were granted is not stated. | Online request form of the ticketing partner's customer service. | Moshtix | AO (Concrete Playground, 2022-11-23) |
| Beach, Please! 2026 (digest L1) | Day-ticket holders: another day, convert to 2027 pass, or refund. | Refund by e-mail, with a ticket for that day and attendance as conditions. | e-mail | Notes (05, digest L1) |

Reading of section 2
- The option menu is not new. The three Beach, Please! options each have a precedent: another day (Primavera 2022, Lollapalooza Chile 2023), next-year pass (BeachLife 2024), conditional refund (Lollapalooza Brasil 2023, Electric Castle 2023, BeachLife 2024).
- Eligibility by ticket type, day and scan status has been used in the wild (BeachLife: arrival time; Lollapalooza Brasil and Electric Castle: unused ticket; Beach, Please!: attended).
- Tools actually used: the ticketing partner's account (PuntoTicket), its support form (Moshtix), a blanket automatic refund (Wireless, SN), an access rule (Primavera 2022), e-mail (Electric Castle, Beach, Please!), a generic form builder (Airtable).
- Scale exists elsewhere: Primavera 2026 had 14,000 to 17,400 eligible day-ticket holders. For Beach, Please! 2026 nobody outside knows the count.
- Rock en Seine 2025 (two headliners out, one replaced): one search found no refund offer.
- No official Beach, Please! page describing the July 2026 options was found. The news page that a search returned for the artist is the January 2026 line-up announcement.

## 3. Refund protection and insurance sold with tickets

| Product | Page read | Level | Covers line-up or organiser changes? | Claim flow |
|---|---|---|---|---|
| Protect Group, Refund Protect (formerly Booking Protect; eventprotect.com redirects to protect.group). Sold by DICE as Refund Protection. | Refundable terms V10 (footer 2026); protect.group home; DICE article (updated 2026-10-01) | AO, AO-JSON | No. Covered reasons are the attendee's own emergencies (illness, death in family, transport failure, severe weather, jury service and similar). A heading on organiser changes excludes events that are cancelled, postponed, rescheduled or cannot be fulfilled by the provider. Line-up not mentioned. DICE sends organiser changes, including headliner changes, to its own refund form. | Self-service web form at form.refundable.me, pre-filled from the ticket, evidence upload, up to 60 days after the event. An AI review step approves clear cases; staff review the rest. |
| ATG ticket protection, administered by SecureMyBooking | terms (updated 2026-03-30) | AO | No. Cast change is listed as an exclusion, as are cancelled, abandoned or rescheduled events. (A search summary claimed the opposite; the page says exclusion.) | Online form at ticket-refunds.com, up to 60 days after the event. |
| Event Protect on a Howler listing | 2021 event listing | AO (weak) | Covers cancelled, rescheduled or curtailed events when the event is in the insured programme. Line-up not mentioned. | Apply directly to Event Protect. |
| iaBilet, Flex-EnGarde | iaBilet terms 5.13 | AO | Coverage not stated in the terms. | Claim cancels the tickets; insurer's payment is the only remedy. |
| TicketPlan | UK page | AO | Not on the page. | Online refund application under /refunds/. |
| XCover | product page | not readable (JavaScript) | unknown | unknown |
| Ticketmaster, Allianz ticket protection | mentioned in the refund article | AO-JSON | Not described; buyers are told to contact the insurer. | unknown |

Reading: the products opened protect the buyer who cannot attend. They exclude organiser-side changes, and none mentions line-up changes as covered. They are not a substitute for exception mode. They do show that a self-service claim form with evidence checks and automated approval is an existing, outsourced pattern.

## 4. The organiser's own platform, and the uncomfortable question

What the documents say (AO today; digest D1 and D2 already record the date conflicts)
- Beach, Please! rules art. 14.13 to 14.17: online refund of the wristband balance, only for amounts loaded online, requested between 12.07.2027 and 17.07.2027 at 23:59. The holder logs into the account, opens the wristband and top-up section and presses the Solicită rambursare button, which appears in place of the Top-up button during that window. The holder enters IBAN and account holder name. One refund per amount. The organiser pays by bank transfer by 15.08.2027. Late requests are not considered. The top-up fee is not refunded.
- Refund policy page: same mechanism, different dates (window 13 to 18 July, button from 14 July). It also states that tickets cannot be returned or refunded and names only the help address.
- Rules on programme changes: art. 16.7 excludes damages and ticket refunds for programme changes; 16.9 no artist is guaranteed; 16.10 the organiser will try to replace an impossible programme item; 16.33 a refund is possible only when a rescheduling is caused solely by the organiser, requested by e-mail to the help address within 30 days.
- Rules, other primitives: upgrade to a higher ticket type for the price difference plus an issuance fee (3.14 to 3.18); tickets nominal and non-transferable (3.6, 4.3); an exchange platform may be announced later (3.8); no article allows changing the day of a day ticket.
- NIBIRU rules: 2.39 and 2.40 line-up changes and rescheduling within the same day give no refund; 7.33 if an event or artist is rescheduled for reasons solely within the organiser's control, the ticket can be used on the new date or at any other NIBIRU event, with a transfer request within 5 days sent exclusively by e-mail; 7.18 upgrades and vouchers are granted at the organiser's discretion and are not an acquired right; 1.9 exceptional refunds are completed by 15 September 2027.
- Operator terms (Event Platform Systems, in force 23.03.2026): organisers alone decide on rescheduling and cancellation (15.14); requests go by e-mail to the operator's contact address (15.3, 15.10, 15.12); refunds to a Romanian IBAN or PayPal (15.4); a voucher of equal value usable on the site can replace money (15.10.1 to 15.10.4); rescheduled events: request within 7 days if the organiser accepts (15.11); whole order only (15.5); nothing on programme, line-up or artist changes; no account button or form for tickets. The final part (clauses 23 to 25) covers contact, governing law and the consumer authority only.
- Notes 31-D (not re-verified): the platform was built by an external studio whose case studies mention cashless and multi-gate access-control integrations; the shop appears to run on a Magento back end; the newer NIBIRU shop has gift and discount codes; the CTO role is open. Off-the-shelf returns extensions for that back end exist (Mageplaza page, AO: customer return or exchange requests, reasons linked to solutions, eligibility by order status and customer group, admin grids, status e-mails).

Could the organiser get most of exception mode from the vendor's existing refund-request flow, plus a web form and a spreadsheet?

Yes for these parts
1. Refund option. The account already has a time-windowed button that replaces another button, collects IBAN and holder name and feeds a bank-transfer list. A ticket-refund variant for one ticket type and day is the same pattern. The account knows the nominal ticket; the access-control integration knows the scan. Eligibility is a database query, not a product.
2. Another day. An access-control rule. Primavera 2022 did it with no claim step at all.
3. Next-year pass. A voucher of equal value (operator terms 15.10), a gift code, or the upgrade flow (rules 3.14 to 3.18).
4. Headcount and worst-case cost before announcing. One query on the vendor's own data.
5. Export lists. Back-office reports.
6. Message drafts in two languages. Any general assistant.
7. The night itself, before any vendor change ships. A form builder plus a ticket export, as BeachLife did with Airtable. A blanket remedy needs no claims at all (30% automatic goodwill refund at Wireless Middle East, SN for the delivery).

No for these parts
1. Readiness. A vendor change needs development during festival week by an external studio while the CTO seat is empty. PuntoTicket needed three days between its notice and the opening of the window. A prepared, rehearsed offer template would be ready the same night.
2. A screen where a non-engineer changes a condition and sees headcount and cost move before deciding.
3. One choice per ticket across three systems (access control, ticketing, finance). With a form this is manual reconciliation, and a form without login cannot prove who holds the ticket.
4. A dated record of who was shown what. Account and mail logs give fragments only.
5. Conditions that mainstream self-service blocks, such as refund only if scanned in.

The catch: every item on the No list is a feature that lives inside the system holding tickets and scans. Built outside, PLAN B can only simulate it. Built inside, it is a module of the vendor's platform.

## 5. Daily mode: closest shipped products

| Product | Page read | Level | Computes from the buyer's own purchase date? | Shows two conflicting official values? |
|---|---|---|---|---|
| Zendesk AI agents | "Adding context to a generative procedure for an AI agent" (updated 2026-11-24); integration articles | AO-JSON | Documented as an instruction: a step-level example uses a purchase date variable and asks the agent to work out whether the purchase is within 30 days. The same article says context cannot guarantee exact behaviour and points to check-condition blocks for flow. Custom API integrations fetch the customer's orders. | Not found. |
| Intercom Fin, Procedures and data connectors | two help articles (one updated 2026-10-01) | AO | Feasible and deterministic: connectors call any API; conditions can be written as Python expressions; code blocks transform the API response. Use cases listed include checking refund eligibility. No date example on the page. | Not found. Contradiction checks report weekly to a teammate (notes 31-A). |
| Ada, Playbooks | step reference | AO | Steps can run an API tool (example: get order details), set a variable with a math expression, and branch. Branch operators listed are text comparisons; no date operator. | Not found. If knowledge lacks the answer the agent says it does not have the information. Glossary conflict audit is on demand (notes 31-A). |
| Gorgias AI Agent | product page 404 today | not opened | SN: a vendor blog describes an agent checking a 30-day return window with store data. Notes 31-D: order history from the Magento app is shown next to messages; AI answers from those orders not confirmed. | unknown |
| Ticket Fairy buyer assistant | guide page | AO | Shows the refund choices that apply to the buyer's ticket and sends a link; the buyer confirms in the account. | not relevant |
| Satisfi Labs | home page | AO | Managed AI agents for sports teams, venues and attractions; no festival client, ticketing integration or policy handling stated on the page. | Not found. |

Reading
- Looking up the customer's order and applying a rule tied to its date is a documented, configurable capability. It needs an order API. Notes 31-D found no public API for the group's platform.
- Daily mode as specified takes a purchase date typed by the buyer. That needs no integration, so a general assistant with the rule pages pasted in does it.
- Showing both conflicting values to the customer instead of picking one: I found no vendor page that documents it. Vendors route conflicts to administrators. This is the only undocumented behaviour in daily mode, it is a prompt-level rule, and it depends on the organiser accepting that its contradictions are displayed to buyers instead of being fixed (digest D1 to D3).
- Late fees are income for a group company (digest S7, D3). Whether the organiser wants buyers reminded of the deadline is unknown.

## 6. Verdict elements

Most dangerous substitute
- The group's own ticketing and account platform, doing what PuntoTicket did in 2023: an in-account option for one day's ticket type inside a fixed window, by reusing the refund-request button that already replaces Top-up for a fixed period. The vendor holds tickets and scans. Fallbacks need no claim flow: a blanket automatic refund, or letting day tickets scan on another day. Interim: an Airtable form.

Unserved gap
- A feature gap inside ticketing platforms: one incident-specific offer defined by ticket type, day and gate-scan status; headcount and worst-case cost before announcing; refund and non-refund options in one menu with one choice per ticket; three reconciled lists; a dated record.
- For daily mode: the conflict-aware answer. Small and easy to copy.

Strongest reason the concept fails
- The friction is written into the organiser's own rules. Programme changes give no refund right (Beach, Please! 16.7; NIBIRU 2.39, 2.40). The cases that are allowed go by e-mail with short deadlines (16.33; NIBIRU 7.33, exclusively by e-mail). Discretionary upgrades are declared not to be a right (NIBIRU 7.18). In July 2026 the refund was the option tied to e-mail and proof of attendance.
- A one-tap refund plus a record of who was shown what raises payouts and documents a precedent. Whether that record has legal weight was not checked [verify].
- Supporting reasons: one remedy offer documented in five editions; volume and handling time unknown; the bottleneck on the night was uncertainty and an embargo (digest L1, L2); the data sits with the vendor, so a hackathon build is a simulation; the demo replays the hosts' worst night of 2026 on stage.

Verdict: build_as_module
- Module of what: the group's ticketing platform, which the group wants other organisers to adopt (digest S10).
- Keep: the organiser-side offer builder with preview and reconciled lists. Thin: the claim page. Reduce: daily mode to a rule card that cites the article and shows both values when two pages disagree.

What would change the verdict
- To do_not_build: organisers say at kickoff that the July 2026 requests were few and closed within days, or that e-mail is intended; the vendor already has an in-account ticket claim or exchange flow; jury criteria favour audience-facing products; several teams bring line-up change tools.
- To build: organisers confirm thousands of e-mails or weeks of refund work after 9 July 2026; the operator provides a ticket and scan export for the hackathon; NIBIRU transfer requests under art. 7.33 recur across its 300-plus events a season (digest notes 06); a second organiser outside the group asks for it.
- First question to ask: how many day-ticket holders used each option in July 2026, and how long did the refunds take (already listed in 32-ideas-operator 3.8).

## 7. Corrections to earlier notes

- 32-ideas-operator 3.4 says no product page describing a remedy for a partial programme change was found and that forms and e-mail are the baseline. Partly superseded: PuntoTicket ran refund and day change in the account for one day's ticket type (2023); Ticket Fairy lets buyers choose between several refund terms; Eventbrite allows self-service change to another date or event per ticket type; bilete.ro lists an artist withdrawing from the line-up as a return case.
- Notes 23 records iaBilet advertising automatic refunds on its services page. Its terms describe requests by e-mail and organiser approval.
- 32-ideas-audience-facing cites a Ticketmaster page from 2020. The current help articles (API timestamps 2026-11-25) show a Request Refund button with an organiser-set window and leave line-up changes to the organiser.

## 8. Sources

| # | URL | Type | Date | Opened |
|---|---|---|---|---|
| 1 | https://beach-please.ro/rules?lang=ro | official rules | undated, read 2026-11-25 | yes |
| 2 | https://beach-please.ro/refund-policy?lang=ro | official policy | undated | yes |
| 3 | https://event-platform-systems.ro/terms.html | operator terms | in force 23.03.2026 | yes (both parts) |
| 4 | https://nibiru.net/legal/politica-de-rambursare | official policy | undated | yes |
| 5 | https://nibiru.net/legal/regulament | official rules | undated | yes (both parts) |
| 6 | https://nibiru.net/intrebari-frecvente | official FAQ | undated | yes, questions only, answers not readable |
| 7 | https://beach-please.ro/news/playboi-carti-2026 | official news | January 2026 content | yes (not about the July incident) |
| 8 | https://beach-please.ro/news/lineup-updates | official news | undated | yes (not relevant) |
| 9 | https://help.ticketmaster.com/hc/en-us/articles/9672063923345-How-do-I-know-if-my-order-is-eligible-for-refunds | vendor help | API updated 2026-11-25 | yes |
| 10 | https://help.ticketmaster.com/hc/en-us/articles/9784845658641-What-happens-if-my-event-is-canceled | vendor help | undated | yes |
| 11 | https://help.ticketmaster.com/api/v2/help_center/en-us/articles/9672441081105.json | vendor help (JSON) | updated 2026-11-25 | yes |
| 12 | https://help.ticketmaster.com/api/v2/help_center/articles/search.json (query on lineup change refund) | vendor help (JSON) | 2026-11 | yes, first part |
| 13 | https://help.ticketmaster.co.uk/api/v2/help_center/articles/search.json (two queries) | vendor help (JSON) | 2026 | yes, first part; nothing on line-up changes |
| 14 | https://dicefm.zendesk.com/api/v2/help_center/en-gb/articles/4409603669777.json | vendor help (JSON) | updated 2026-02-12 | yes |
| 15 | https://dicefm.zendesk.com/api/v2/help_center/en-gb/articles/47059655718929.json | vendor help (JSON) | updated 2026-10-01 | yes |
| 16 | https://support.eventbrite.com/api/v2/help_center/en-us/articles/34821364165650.json | vendor help (JSON) | edited 2026-07-16 | yes |
| 17 | https://support.eventbrite.com/api/v2/help_center/en-us/articles/34864754283410.json | vendor help (JSON) | edited 2026-05-28 | yes |
| 18 | https://support.eventbrite.com/api/v2/help_center/articles/search.json (query on transfers and refund policy) | vendor help (JSON) | 2026-11 | yes, first part |
| 19 | https://www.eventbrite.com/features/refunds/ | vendor product page | undated | yes |
| 20 | https://www.axs.com/about-purchase-agreement_US_v6.html | vendor terms | last updated 2023-09-06 | yes |
| 21 | https://support.axs.com/api/v2/help_center/articles/search.json | vendor help (JSON) | 2023 to 2025 | yes |
| 22 | https://www.universe.com/terms | vendor terms | undated | yes, first part |
| 23 | https://support.universe.com/api/v2/help_center/articles/search.json | vendor help (JSON) | 2026 | yes, first part |
| 24 | https://feverup.com/legal/terms_en.html | vendor terms | undated | yes, first part, two passes |
| 25 | https://support.feverup.com/api/v2/help_center/en-us/articles/42269628034964.json | vendor help (JSON) | edited 2026-10-16 | yes |
| 26 | https://support.shotgun.live/api/v2/help_center/en-us/articles/16485612162706.json | vendor help (JSON) | edited 2026-09-04 | yes |
| 27 | https://support.shotgun.live/api/v2/help_center/articles/search.json (article 16485020135186) | vendor help (JSON) | updated 2026-09-25 | yes |
| 28 | https://www.howler.co.za/events/shutdown-fest-c084 | event listing | event of 2021-12-31 | yes |
| 29 | https://pages.iabilet.ro/policies/iabilet/termeni-si-conditii/ro-RO?application=iabilet-ro | vendor terms | undated | yes |
| 30 | https://www.bilete.ro/info/ajutor/returnare/ | vendor help | undated | yes |
| 31 | https://www.entertix.ro/termeni-si-conditii.html | vendor terms | undated | yes |
| 32 | https://www.puntoticket.com/lollapalooza-comunicado-cliente-2023 | vendor notice | 2023-03-01 | yes |
| 33 | https://www.biobiochile.cl/especial/lollapalooza/noticias/2023/03/01/blink-182-cancela-show-en-lollapalooza-chile-como-pedir-la-devolucion-del-pase-diario.shtml | press | 2023-03-01 | yes |
| 34 | https://patch.com/california/redondobeach/beachlife-refunds-open-after-high-wind-cancellation | press | 2024-05-13 | yes |
| 35 | https://www.dci.com.br/dci-mais/musica/como-pedir-reembolso-do-lollapalooza-2023-apos-cancelamento-de-drake/ | press | 2023-03-26 | yes |
| 36 | https://www.euronews.ro/articole/the-chemical-brothers-nu-mai-vin-la-electric-castle-2023 | press | 2023-07-21 | yes |
| 37 | https://www.catalannews.com/culture/item/the-strokes-cancel-june-3-primavera-sound-appearance-due-to-covid-19 | press | 2022-06-02 | yes |
| 38 | https://en.ara.cat/culture/we-celebrate-that-all-institutions-are-betting-primavera-sound_1_5760464.html | press | 2026-06-07 | yes |
| 39 | https://thefestivals.uk/primavera-sound-statement-following-severe-weather-problems/ | press | 2026-06-05 | yes |
| 40 | https://barcelonasecreta.com/en/primavera-sound-2026-ticket-refund-thursday/ | press | 2026-06-05 | yes |
| 41 | https://theneedledrop.com/news/playboi-carti-cancels-two-festival-appearances-one-just-hours-before-he-was-scheduled-to-perform/ | press | 24 November, year not shown | yes |
| 42 | https://concreteplayground.com/perth/arts-entertainment/music/festival-x-megan-thee-stallion-cancelled/amp | press | 2022-11-23 | yes |
| 43 | https://www.refundable.me/extended/en/ | refund protection terms | V10, footer 2026 | yes |
| 44 | https://www.protect.group/ | vendor site | 2026 | yes |
| 45 | https://www.atgtickets.com/legal/ticket-protection | refund protection terms | updated 2026-03-30 | yes |
| 46 | https://www.ticketplan.com/ and /uk/ | vendor site | undated | yes (no coverage text) |
| 47 | https://www.ticketfairy.com/guides/let-buyers-refund-themselves.md | vendor guide | undated | yes |
| 48 | https://www.ticketfairy.com/features/orders-refunds-and-resale/refunds-and-cancellations.md | vendor feature page | undated | yes |
| 49 | https://help.ticketsource.com/en/article/setting-a-refund-and-exchange-policy-shwdw2/ | vendor help | updated 14/08/2025 | yes |
| 50 | https://help.humanitix.com/en/articles/8897185 | vendor help | undated | yes |
| 51 | https://help.skiddle.com/en/articles/5323992-the-lineup-has-changed-can-i-have-a-refund | vendor help | 2026-07-01 | yes |
| 52 | https://www.mageplaza.com/magento-2-rma/ | extension product page | undated | yes |
| 53 | https://fin.ai/help/en/articles/13976198-fin-procedures-and-data-connectors-explained | vendor help | undated | yes |
| 54 | https://fin.ai/help/en/articles/13976221-how-to-use-data-connectors-in-fin-procedures | vendor help | 2026-10-01 | yes |
| 55 | https://support.zendesk.com/api/v2/help_center/articles/search.json (article 10861082840730) | vendor help (JSON) | updated 2026-11-24 | yes, first part |
| 56 | https://docs.ada.cx/docs/automation/playbooks/step-reference.md and https://docs.ada.cx/llms.txt | vendor documentation | undated | yes |
| 57 | https://satisfilabs.com/ | vendor site | undated | yes |
| 58 | https://www.seetickets.com/Content/Terms-and-Conditions ; https://www.seetickets.com/content/tandcs-usa ; https://nectar.seetickets.com/content/terms-and-conditions | vendor terms | n/a | no (403) |
| 59 | https://www.eventim.co.uk/help/terms/ ; https://www.eventim.com/help/terms/ | vendor terms | n/a | no (timeouts) |
| 60 | https://support.weezevent.com/en/legal-obligations-event-cancellation-or-change-of-event ; https://support.weezevent.com/en/refunding-attendees-if-event-cancelled | vendor help | n/a | no (redirect loops) |
| 61 | https://whatson.ae/?p=327537 | press | n/a | no (403) |
| 62 | https://www.moneysavingexpert.com/news/2022/08/leeds-festival-line-up-change-leaves-fans-raging---your-refund-r/ | consumer press | 2022-08 | no (403) |
| 63 | https://beachlifefestival.com/refunds ; https://beachlifefestival.com/post/beachlife-2024-high-wind-cancellation-refund-policy ; https://easyreadernews.com/beachlife-issues-sunday-wind-refunds | official site, press | 2024 | fetched, body not returned |
| 64 | https://www.biobiochile.cl/especial/lollapalooza/noticias/2023/03/09/acusan-rechazos-en-devolucion-de-entradas-a-lollapalooza-tras-baja-de-blink-182-lotus-explica-razones.shtml | press | 2023-03-09 | no (search summary) |
| 65 | https://www.xcover.com/en/event-ticket-protection ; https://www.gorgias.com/products/ai-agent ; https://amasty.com/rma-for-magento-2.html ; Adobe returns documentation URL | vendor pages | n/a | no (empty, 404, 403, 404) |
| 66 | https://www.livenation.co.uk/ticketterms ; Download 2026 terms PDF ; Academy Music Group terms | promoter terms | n/a | no (search summary: line-up changes at multi-performer events are not material changes) |

## 9. Searches run (22 of 25)

1. Line-up change and artist cancellation refund policy, restricted to Ticketmaster, DICE, See Tickets and AXS domains.
2. Cancelled, postponed, rescheduled, line-up change refund help, restricted to Eventbrite, Universe, Howler, Weezevent, Fever, Shotgun and Eventim domains.
3. Romanian terms on cancelled and rescheduled events, restricted to iaBilet, bilete.ro and Entertix.
4. DICE refund policy, line-up or headliner change, Waiting List.
5. Refund on cancelled, rescheduled or changed programme, restricted to Universe, Howler, Fever and Eventim.
6. Ticket refund protection terms and line-up change exclusions (XCover, TicketPlan, Booking Protect).
7. Festival headliner cancelled, single-day ticket holders offered refund, exchange or another day, 2025 and 2026.
8. Primavera Sound, The Strokes, day ticket refund, DICE.
9. Lollapalooza Brasil, Drake, refund request for day tickets.
10. Romanian festivals: artist cancelled, day tickets, refund options (Summer Well, Untold, Neversea, Electric Castle, SAGA).
11. Playboi Carti festival cancellations and refunds offered.
12. Rock en Seine 2025 headliner cancellation and refunds.
13. Lollapalooza Chile headliner change, refund request, PuntoTicket, consumer authority.
14. Festival X, Megan Thee Stallion, refund request.
15. Intercom Fin procedures and data connectors, order date and refund window.
16. AI support agents and conflicting knowledge sources.
17. Beach, Please! 2026 day ticket refund by e-mail, 2027 pass, another day.
18. Primavera Sound 2026 Thursday refund process.
19. AI agents computing return window from order date (Gorgias, Ada, Decagon).
20. Material alteration and multi-performer event wording in UK purchase policies.
21. BeachLife Festival evacuation options and claim form.
22. Ticketing platform features for self-service refund requests and exchanges.

## 10. Dead ends and cautions

- Blocked or failed: See Tickets (403), Eventim (timeouts), Weezevent (redirect loops), whatson.ae (403), MoneySavingExpert (403), Amasty (403), Gorgias product page (404), Adobe returns documentation (404), Howler terms (404), XCover (JavaScript only), web.archive.org (not reachable by the tool), one Ticketmaster UK article through the API (401).
- Blocked help centres that I read through their public JSON endpoints instead: DICE, Eventbrite, Fever, Shotgun. The text is the same article content; the timestamps are the API's.
- Two search summaries were wrong when checked against the page: one said the ATG protection product refunds a cast change (the terms exclude it); one placed the BeachLife evacuation in 2025 (it was May 2024).
- Not verified: how Primavera 2026 and Lollapalooza Brasil 2023 collected refund requests; how the Wireless Middle East refund was delivered and in which year; the rejections for three-day pass holders in Chile; the BeachLife verification by wristband time stamps.
- No official Beach, Please! page describing the July 2026 options was found.
- Whether the vendor already has an in-account ticket claim, exchange or voucher flow is unknown from outside.
- The inference that the festival shop runs on a Magento back end comes from notes 31-D and was not re-verified.
- No text inside any fetched page tried to instruct the agent. The search tool appends its own reminder to cite sources; sources are listed in section 8.
- No legal source was read. Statements about refund rights are the documents' own wording, not legal findings [verify].
