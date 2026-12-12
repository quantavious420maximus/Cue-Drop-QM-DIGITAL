# 31 - Red team: Concept A, fact registry with change propagation

Research date: 2026-11-25. Role: disprove the concept, not improve it.

Method notes for whoever re-opens the sources
- Every page marked "opened" was read through WebFetch, which passes the page to a small summarising model. Values are therefore "as extracted" (check level AO in the digest's legend). Values confirmed by a second, targeted fetch are marked "(two passes)". Re-read before quoting any figure publicly.
- Searches used: 8 of the 15 allowed. Listed in section 12.
- No page I opened contained text addressed to an AI reader. The search tool's own "include sources" reminder and one redirect notice are tool messages, not page content.
- Levels: A = the organisation's own page or document; B = vendor or third-party claim; C = my hypothesis or inference.
- Quotes are kept under 12 words. Numbers are only those written on a page I opened, or counts I state as mine.

---

## 0. Bottom line

Verdict: build_as_module. Not a standalone build.

- The half that can be demoed (audit of public pages, assistant that answers only from approved facts) is a commodity: I reproduced the audit with a general tool in a handful of prompts (section 1), and it ships as a feature in several help-desk products (section 3).
- The half that would be distinctive (registry with owners and surfaces, change propagation with a log) cannot be shown credibly in 24 hours without write access, and the evidence for it is drift, not loss.
- Showing the organiser its own contradictory refund deadlines in front of a jury is a real social risk (section 6).
- What survives: a small grounding layer (fact table with source sentence, scope, owner; a conflict gate; an impact list on change) inside a larger system.

---

## 1. The cheap real test

Question: how much of audit step (1) can a person reproduce with a general-purpose AI assistant and no product?

Protocol (what I actually did)
1. One hint-free extraction prompt per page ("list every concrete operational fact, with article number and a short fragment"), sent to the fetch tool's small model. Pages: https://beach-please.ro/rules?lang=ro , https://beach-please.ro/refund-policy?lang=ro , https://beach-please.ro/faq . No mention of refunds, hours or channels in the prompt. Returned: 105 numbered facts for the rules, 37 for the refund policy, 5 question and answer pairs for the FAQ.
2. I compared the three lists myself.
3. One plain ask on a single page (https://beach-please.ro/refund-policy?lang=en): "list any internal contradictions, ambiguities or missing information".
4. One targeted second pass on the rules page to confirm exact wording of seven articles.

Honesty note: the comparison in step 2 was not blind. I had read the digest, which lists D1, D2 and D4. The extraction prompts were hint-free, and the items marked "new" below were not in the digest.

Result A: contradictions between the three pages

| # | Item | Rules (RO) | Refund policy | FAQ | Kind | Known before? |
|---|---|---|---|---|---|---|
| T1 | On-site refund after the event, Monday 12 July 2027 | art. 14.10: 12:00 to 20:00 (two passes) | 08:00 to 21:00 | n/a | hard | digest D1 |
| T2 | Online refund request window | art. 14.13: 12.07.2027 to 17.07.2027, 23:59; art. 14.17: later requests ignored | 13 to 18 July 2027, 23:59 | n/a | hard | digest D2 |
| T3 | Start of online requests, inside the policy page | n/a | window from 13 July, button "starting Wednesday, July 14" | n/a | internal | digest D2 |
| T4 | Where to buy | art. 3.1: platform run with Event Platform Systems, Iabilet.ro, authorised partner campaigns; page metadata also names bilete.beach-please.ro | metadata names tickets. and bilete. subdomains | buy only from tickets.beach-please.ro | hard on its face | digest D4 |
| T5 | Name of the account section for refunds | art. 14.14: "Brățară și top-up" (two passes) | "Brățări, Top-up, Tranzacții" | n/a | minor label mismatch | new |
| T6 | Parental declaration for ages 15 to 17 | art. 5.3: carry the original for the whole festival, and the organiser retains it after wristband issue (two passes; the small model itself called this inconsistent) | n/a | carry it at wristband collection | internal | new as a flagged inconsistency |
| T7 | Accepted identity documents | art. 2.4 and 14.1: "un document de identitate", no type named (two passes) | n/a | ID card, passport or driving licence | specification gap | new |
| T8 | Tickets bought elsewhere | art. 12.4 refers to platforms provided by the organiser; art. 3.1 also authorises Iabilet.ro and partner campaigns | n/a | n/a | internal, soft | new |
| T9 | Maximum refundable amount | art. 14.3: 3,000 RON cap on top-up and on refundable amounts (two passes) | full remaining balance; only the 1,500 RON cash cap is stated | n/a | omission, probably not a conflict | new |
| T10 | Payment date of online refunds | art. 14.17: 15.08.2027 | "15 August", no year | n/a | incomplete | file 04 |
| T11 | Where refunds are paid | art. 14.10 to 14.11: counters in the festival zone and at the main entrance | Top-Up Points; specially arranged cash desks on Monday | n/a | wording | new |

Weekday check (mine, computed locally): 11 July 2027 is a Sunday, 12 July a Monday, 14 July a Wednesday. The policy page's weekdays are consistent with the 2027 calendar.

Result B: the plain single-page ask returned 9 items for the refund policy page
- 1 real internal contradiction (13 versus 14 July).
- 5 real ambiguities or omissions (no year on 15 August, unclear "above deadline", handling above 1,500 RON, no closing hour or booth location, the form is not described).
- 1 real but minor metadata mismatch (two ticket domains named, one offer URL).
- 2 false positives: offers valid from 2026 for a 2027 festival; Monday refunds falling after the event end date.
- So 2 of 9 flags were false. A naive audit needs human triage.

Not contradictions (a diff tool would flag them): "until 12.07.2027 at 05:00" versus "Sunday 11 July until the festival closes" describe the same night.

Result C: drift found outside the three pages while reading the organiser's other assets (all AO, re-read before use)
- O1. Ticketing operator terms, https://event-platform-systems.ro/terms.html , in force from 23.03.2026 (two passes): "2 or 3 monthly installments" with an added administration fee. Beach, Please! rules art. 3.19 to 3.20: up to 8 monthly instalments, no interest.
- O2. Operator terms cl. 9.6: late personalisation costs "a service fee of 75 lei" from day 8. Beach, Please! rules art. 4.2: 15 EUR. The Black Friday rules also say 75 lei (digest D3). Hypothesis (C): the campaign rules were drafted from the operator's template.
- O3. Operator terms cl. 11.2.6: seven automatic retries, a final attempt, then a grace period. Rules art. 3.22: three retries within seven days.
- O4. Operator terms cl. 15.10: buyer cancellation refunds of the full price, 70% or 50% by timing. Rules art. 3.7: tickets cannot be returned or refunded. The operator terms say organisers' own terms apply in parallel, so this is a precedence question, not a proven contradiction.
- O5. NIBIRU iOS listing, https://apps.apple.com/us/app/nibiru/id6787697821 : description says open daily from July 16 to August 30, 2026 (46 days, my count). Digest L5 says the season ran 53 days; the homepage now sells 24 June to 5 September 2027. A stale third-party surface.
- O6. Beach, Please! homepage today: "Black Friday is still on", 20% off General Access, button to https://www.emag.ro/label/bp , link to the Black Friday rules. Confirms digest D5 as read through the fetch tool.
- O7. The 2027 ticket shop page metadata names five artists (the 2026 headliners per file 04, D10). Whether they are rebooked is unknown.

What the test shows
- For a known set of three pages, step (1) is a prompt, not a product. The three digest items that concern these pages (D1, D2, D4; rows T1 to T4) surfaced from hint-free extraction, plus seven smaller ones (T5 to T11). Effort: 3 extraction prompts, 1 comparison, 1 plain ask, 1 confirmation pass. In my judgment that fits the ten-minute frame for someone who pastes the pages.
- The whole Beach, Please! legal and info corpus is small: the sitemap lists 39 URLs, of which 10 are legal or info pages and 22 are news articles (as counted by the fetch tool). The Black Friday rules and the minor declaration are not in the sitemap.
- What a product would add beyond the prompt: (a) finding and keeping the list of surfaces, including client-rendered ones (NIBIRU FAQ answers, ticket shop, account portal), PDFs and third-party pages; (b) repeating the check on a schedule and timestamping changes on pages that carry no date or version; (c) triage of false positives and precedence between documents; (d) scope by brand and edition (the two brands on one ticketing platform have different cashless caps, digest D6); (e) a record of decisions. None of these is detection. (a) and (b) are a crawler plus a scheduled prompt.
- NIBIRU is larger: the sitemap holds about 430 URLs in Romanian and English pairs, about 298 of them event pages (two fetches, counts by the fetch tool, approximate), plus 3 campaign rule PDFs and 1 addendum on https://nibiru.net/legal/regulament-campanie . A one-shot paste does not cover that. A script does.

---

## 2. What the organiser already has (read today)

| Asset | What I found | Level | URL |
|---|---|---|---|
| Ticketing vendor site | A one-page site: "Whitelabel Event Ticket Management System", a status indicator, one contact e-mail, legal entity and address. No features, clients, team, API, CMS, FAQ tool, AI or support desk are mentioned. | A | https://event-platform-systems.ro |
| Ticketing vendor terms | In force from 23.03.2026. The operator is an intermediary; organisers sell through their own sites. Platform and payment questions go to the operator's e-mail; event rules, rescheduling and cancellation are the organiser's responsibility. Bot detection can block purchases (cl. 18). No API, content tool or AI named. | A | https://event-platform-systems.ro/terms.html |
| NIBIRU article on the operator | Calls it the technical ticketing operator of the NIBIRU ecosystem. Nothing on support, AI, API or content tools. Undated. | A | https://nibiru.net/article/eps-infrastructura-din-spatele-experientei-nibiru |
| CTO job ad | Platform live for Nibiru and Beach, Please!. AI wanted in recommendations, pricing, support, fraud detection, internal automation. No stack, support tool or content tool named. | A | https://nibiru.net/cariere/cto |
| NIBIRU FAQ | Two categories, 32 and 27 entries (the last is a closing prompt). Answers are client-rendered and were not readable. Questions include what to do when an e-mail got no reply, what a Resolution Point is, and what to do when a refund takes longer. No chat widget or assistant visible. | A | https://nibiru.net/intrebari-frecvente |
| NIBIRU contact | A form (name, e-mail, phone, details), no topic selector, no e-mail address, phone, WhatsApp or chat listed. | A | https://nibiru.net/contact |
| NIBIRU homepage | Says the official app has just launched, with iOS and Android links. Footer: FAQ, campaign rules, official rules, refund policy, ANPC dispute badges. No chat or assistant. | A | https://nibiru.net/ |
| NIBIRU iOS app | Seller: Live Events Operations SRL. Features listed: buy and store tickets, calendar and line-ups. No FAQ, rules, chat, assistant or notifications mentioned. No ratings yet. | A | https://apps.apple.com/us/app/nibiru/id6787697821 |
| Beach, Please! FAQ | Five questions, English text. No chat, form or phone. Support e-mail only in page metadata. | A | https://beach-please.ro/faq |
| Beach, Please! iOS app | Version 2.0.7 (5 Nov). Has its own FAQ section (release note of 9 Jul 2025 says it was updated), line-up, timetable, map, news, check-in, wallet. 3.8 from 72 ratings. One review says line-up and food-court data were wrong. Published under an individual developer account. | A, review B | https://apps.apple.com/ro/app/beach-please/id6517347898 |
| Beach, Please! homepage | No chat widget, no FAQ, no app links in the fetched content. Every page I fetched carries the same structured-data block (event dates, six prices, ticket URL, support e-mail). | A | https://beach-please.ro/ |
| Crawl permissions | Both robots.txt files allow all crawlers; beach-please.ro disallows only /api/. Sitemaps are published. | A | https://beach-please.ro/robots.txt , https://nibiru.net/robots.txt |

Readings (C)
- Support today looks like e-mail and a contact form, with no visible help-desk product. That is demand for part (3), and it is also why an off-the-shelf help desk is the obvious purchase.
- The FAQ exists on at least two Beach, Please! surfaces (website, app). That is a real second surface to keep in sync.
- Facts are owned by at least four legal entities named in the documents: Urban Nights SRL (festival organiser), Beach Please Festival SRL (fees), Live Events Operations SRL (resort organiser and app seller), Event Platform Systems SRL (operator with its own terms). One registry across them needs a governance decision.
- The shared structured-data block suggests the site already templates some facts from one place. Refund hours and fees could be moved there by a developer. Not verified.

---

## 3. Substitutes (vendor pages opened today)

Closeness: R = makes_it_redundant, P = covers_a_part, A = adjacent.

### 3.1 AI help desks and knowledge quality

| Product | What its own page says | Close | URL | Opened |
|---|---|---|---|---|
| Intercom Fin, AI Recommendations | Flags missing, unclear, duplicate and contradictory content. Duplicate and contradiction checks run every Sunday over articles, snippets and webpages, up to 20 suggestions, a teammate accepts or rejects. Needs the Pro add-on. No per-fact owner, surface list or push to external channels. | P (both demoable parts) | https://www.intercom.com/help/en/articles/11394959-use-ai-powered-content-suggestions-to-improve-fin | yes |
| Fin pricing | $0.99 per outcome, 50 outcomes per month minimum with another help desk; Pro add-on from $100 per month; 14-day free trial. | n/a | https://fin.ai/pricing | yes |
| Zendesk admin copilot | Knowledge insights flag "stale or conflicting articles", gaps, readability and translation needs; changes must be previewed and confirmed. Suite or Support plans, Professional and above. Scan method and sources not described. | P | https://support.zendesk.com/hc/en-us/articles/10013995711386-About-admin-copilot | yes |
| Ada, Glossary | A term glossary per language with definitions; a conflict audit against instructions, coaching and knowledge runs on demand through its MCP server, not automatically. | P | https://docs.ada.cx/docs/automation/glossary | yes |
| Forethought | Flags overlapping articles, duplicate chatbot replies and outdated content; gap analysis from tickets and searches; drafts articles. Internal support data only. | P | https://forethought.ai/solutions/ai-powered-knowledge-base | yes |
| Guru | A verifier per card, review intervals, daily knowledge agents with rules (including near-duplicates), a Quality Log, last-verified by whom and when, and an answer mode limited to verified sources. No conflict rule described on this page. | P | https://help.getguru.com/docs/verifying-and-unverifying-cards | yes |
| Alhena | Checks each new or edited FAQ against active FAQs for logical contradictions, in real time; flagged FAQs stay active with a warning. E-commerce customers. Published 2026-05-26. | P | https://alhena.ai/blog/faq-conflict-detection-ai-knowledge-base/ | yes |
| Bloomfire | Continuous chunk-level comparison of facts and figures across the knowledge base, side-by-side view, assignment to an expert, re-check after the fix. | P | https://bloomfire.com/blog/conflicting-content-detection-guide/ | yes |
| Shelf | Says it continuously identifies outdated, duplicate and conflicting information before AI uses it. Enterprise, no pricing. | P | https://shelf.io/ | yes |
| Kapa | Indexes docs, PDFs and sites for grounded retrieval with refreshes; a coverage-gaps page exists; conflict detection is not mentioned on the docs home. | A | https://docs.kapa.ai/ | yes |
| Glean | Internal enterprise search; the overview page mentions no verification, conflict or staleness feature. | A | https://www.glean.com/product/overview | yes |

### 3.2 Festival and event tools

| Product | What its own page says | Close | URL | Opened |
|---|---|---|---|---|
| Live Nation "Melody" on Salesforce Agentforce | AI guide for BottleRock in the festival app. A live Airtable feed is the system of record for line-up, set times, vendors and venue details; policy answers are grounded on the public website; it declines when information is not in approved sources and routes to support. 30 days from concept to launch with Salesforce engineers. 16,980 sessions and 37,240 interactions in 12 days. Dated 2026-07-17. | P | https://www.salesforce.com/customer-stories/live-nation/agentic-guide-bottlerock-festival/ | yes |
| Capacity, "Festy" | Website chatbot for a two-day festival; knowledge base built in under 24 hours; "1000+" questions, "90%" answered (vendor figures). | P | https://capacity.com/customer/festival-of-nations/ | yes |
| Ticket Fairy, Concierge and Event Operating System | Concierge: website chat that answers from the organiser's own answers, pages and events and sells tickets. Operating system: 19 modules listed, an assistant that reads contracts and riders, an MCP server. No FAQ management, no buyer-facing change notices, no general cross-document check. | P | https://www.ticketfairy.com/event-operating-system ; https://www.ticketfairy.com/features/ai-ticket-concierge/sell-tickets-through-ai-assistants | yes |
| Ticket Fairy blog on event AI | Recommends one central knowledge base feeding all support channels and feeding changes to the assistant at once. Dated 2026-01-08. | n/a | https://www.ticketfairy.com/blog/beyond-chatbots-practical-ai-solutions-transforming-event-operations-in-2026.md | yes |
| Appmiral | CMS to update timetables, news and practical information in a white-label app; "Trusted by 250+ festivals & events". No consistency check, FAQ feature, assistant or API mentioned. | A | https://www.appmiral.com/ | yes |
| Leap Event Technology (ex Greencopper) | App builder; schedule embed that syncs with the website; targeted push. No assistant, API or consistency check mentioned. | A | https://leapevent.tech/gc/ | yes |
| Sched | "One schedule. Every channel." for conferences and education; site and app from the same event data. Festivals not mentioned. | A | https://sched.com/ | yes |
| FestivalPro | Back-office suite with a public website, attendee app and bulk mail. Nothing on fact consistency, AI or API on the homepage. | A | https://www.festivalpro.com/ | yes |
| Woov | Connection refused. | unknown | https://woov.com/ | no |

### 3.3 Analogues from other sectors

| Product | What its own page says | Close | URL | Opened |
|---|---|---|---|---|
| Akeneo PIM | "single source of truth" for product data, validation rules, approval workflows, roles, syndication to "500+ retailers and marketplaces", audit trail. Retail catalogues. | A | https://www.akeneo.com/akeneo-pim/ | yes |
| Salsify | Central product record, validation, workflow engine, syndication network, AI audits of data quality. Brands and retailers. | A | https://www.salsify.com/ | yes (the /pim URL returned 404) |
| Sanity | "One source for every site, app, and channel"; a usage count per item; releases; workflows shared by people and agents; a content agent that audits and edits at scale; localisation. Covers surfaces the organiser owns, if the site ran on it. | P | https://www.sanity.io/ | yes |
| Contentful | Single source, reuse across channels and regions, AI actions for translation. No audit of accuracy mentioned. | A | https://www.contentful.com/ | yes |
| Acrolinx (page now branded Markup AI) | Checks brand voice, style, terminology and risky claims before publication. No comparison of facts across pages. | A | https://www.acrolinx.com/ | yes |
| Siteimprove Policy | Finds content on the organisation's sites that breaks its standards and lists matching pages for editors. It reports, it does not fix. Modified 2026-10-15. Content-match details (search for an outdated word) come from a search summary of another help article. | P (small) | https://help.siteimprove.com/support/solutions/articles/80000448335-introduction-to-policy | yes |
| Visualping | Watches any public page, highlights changed text, AI marks important changes, alerts by e-mail, Slack, Teams, webhook. Free personal plan. Compares a page with its own past, not two pages. | P (monitoring of third-party surfaces) | https://visualping.io/ | yes |
| Distill | Watches parts of pages, PDFs and private pages, keeps a version history. Free tier: 25 local and 5 cloud monitors. Same limit as above. | P (same) | https://distill.io/ | yes |
| PowerDMS | Policy distribution with required sign-off for public-safety agencies. No fact extraction. | A | https://www.powerdms.com/ | yes |
| Atlassian Statuspage | One update sent by e-mail, SMS, webhook, Slack or Teams to subscribers, with templates and roles. Free plan with 100 subscribers. Built for software services. | A | https://www.atlassian.com/software/statuspage | yes |

Findings across the three tables
- Contradiction detection inside a knowledge base is described as a feature on the pages of five products I opened (Intercom, Zendesk, Alhena, Bloomfire, Shelf). Release status is not stated on the Zendesk page.
- A festival assistant grounded on one system of record has already run at a Live Nation festival (BottleRock 2026), with the record kept in Airtable.
- I found no product that keeps a per-fact owner plus the list of surfaces for an event, including surfaces the organiser does not control, and drafts bilingual updates per channel with a notification log. The nearest patterns are product information management (retail) and a structured CMS.
- I found no page documenting an assistant that refuses because two official sources disagree and then flags staff. Alhena keeps both FAQs active; Melody declines when information is absent.

---

## 4. The uncomfortable question: a tool they probably already have

| Part of Concept A | Generic tool that covers it | Covered? |
|---|---|---|
| Audit of a known set of pages | General AI assistant with the pages pasted | Yes (section 1) |
| Audit of client-rendered pages, PDFs, about 430 NIBIRU URLs | Same, but a person must collect the text; a script is needed for scale | Partly |
| The registry itself (fact, value, scope, owner, surfaces, last checked) | Shared sheet, Airtable or Notion. Live Nation's guide used Airtable as system of record | Yes at this scale |
| Drift between the organiser's own pages | The website: render refund hours and fees from the same config that already feeds the shared data block | Yes, as developer work (C, not verified) |
| Stale known values on own pages | Site search, or a Siteimprove-type policy | Yes |
| Change checklist per fact | Filter the table by fact | Yes |
| Bilingual drafts per channel | General AI assistant | Yes |
| Approval | Whatever channel they approve in today | Yes, without a record |
| Log of who was told what and when | Row history and comments | Weak; not queryable, not tied to delivery |
| Watching partner listings, app store text, press guides | Visualping or Distill alert on change; nothing compares them with the registry | Partly |
| Notarised campaign rules | No tool: changes need an addendum (the Black Friday rules got one on 09.11.2026 per file 04) | No |
| Public support assistant with refusal, citation, logging, escalation | Needs a product, but an off-the-shelf one exists at $0.99 per outcome | Bought, not built |
| The ticketing back-office | Unknown. The vendor's public site documents no content tool or API | Unknown |

Net: a table plus a general assistant covers the audit, the registry, the checklist and the drafts. What is left for a custom product is monitoring of surfaces the organiser does not own, a conflict-aware public assistant, and a delivery log.

---

## 5. A 24-hour prototype without privileged access

Can be real
- Crawl of public pages (robots.txt allows it; stay off /api/ and do not hammer the ticket shop, the operator's terms describe bot blocking).
- Extraction of facts with source sentence, article number, URL and fetch time; storage in a small table with scope (brand, edition, validity).
- Conflict detection between surfaces, with a human triage screen.
- A sandbox assistant that answers from the table, cites, and refuses when a fact is in conflict.
- A headless browser for client-rendered text (NIBIRU FAQ answers).

Must be simulated, and said so on screen
- Owners and approvers (invented role names, not real staff).
- Publishing to the website, app, ticket shop, partner listings and social accounts.
- The notification log.
- The change event itself: replay a past public change from press reports (for example the 2026 headliner slot move, digest L1), or use a fictional festival.
- Deployment inside the ticketing platform.

Cannot be shown credibly in 24 hours
- Which of two conflicting values is true. Only the organiser knows.
- Real propagation time and real adoption.
- Any effect on support volume.
- Precision and recall beyond a few dozen facts.
- That a log of known contradictions is something the organiser's lawyers want to exist (C).

---

## 6. Social risk of the demo

How it could backfire
1. The items are about money and deadlines: two official pages give different refund hours and different online windows, and the rules say late requests are ignored (art. 14.17). On a projector this reads as an audit of the host, not as a product.
2. Consumer-protection sensitivity: the digest records an ANPC fine against a Romanian ticketing site over refunds in 2024 (I7) and a rule that lets the organiser change terms without notice (D14). I have not checked any statute; treat the legal angle as [verify].
3. The homepage still advertises a Black Friday offer whose published rules ended on 10.11.2026 (digest D5, seen again today). Pointing at a live marketing claim is sharper than pointing at a typo.
4. The pages carry no version and can be corrected at any time. If they are fixed before the demo, a live run shows nothing; showing timestamped snapshots instead looks like keeping evidence.
5. The jury is unknown (digest H2). Staff of the four organising brands are likely in the room, and some of the facts belong to legal entities other than the one a juror works for.
6. The same contradictions are found by anyone with a general assistant. Another team may show them too, less carefully.

How to frame it
- Do not lead with the audit. Lead with the scenario the organisers have lived (a late programme change) or with a safe support assistant.
- Run the public demo on a fictional festival seeded with the same kinds of drift. Say that real pages were tested and that the list was handed to the organiser privately beforehand.
- If one real example is wanted, pick a harmless one (the account section named two ways) and show the fix, not the fault.
- Present consistency as the readiness check for AI support, which is how the help-desk vendors pitch it, and which matches the CTO ad (digest S10).
- Avoid the words error, illegal, misleading. Say "two sources, one question".

---

## 7. Why it fails, ranked

1. Commodity where visible, unprovable where distinctive (strongest). See section 0.
2. Evidence shows drift, not loss. No complaint, dispute or support count tied to these contradictions was found. The NIBIRU FAQ questions about unanswered e-mails and slow refunds show support latency, not harm from contradictions.
3. Late-change cases point at decision latency. Digest L1 and L2: communication was held while checking; nothing could be announced until the plane was in the air. A propagation tool does not shorten that. It could help the follow-through (L1's three options for day-ticket holders had to reach every channel).
4. Ownership. Four legal entities, one individual app account, an operator whose terms push event rules back to organisers. Nobody at the hackathon can appoint the owner of a fact.
5. One-off value at Beach, Please!. The 11 items of section 1 sit on three pages, and the sitemap lists 10 legal or info pages (plus two unlisted documents); once corrected, the audit has nothing to show until the next edition rollover.
6. Crowding (C). A support assistant is the default idea and is named in the organiser's own CTO ad. A vendor claims a festival knowledge base built in under 24 hours.
7. Jury fit (C). Digest H5: winners of a comparable hackathon were audience-facing. Against that, digest H3 asks for something usable in the industry.
8. Embarrassment. Section 6.

---

## 8. Where the concept survived

- No festival or event tool I opened describes cross-surface consistency or FAQ governance.
- No help-desk page I opened documents refusal on conflict with a staff flag.
- Drift is recurring and multi-document, which favours a continuous check over a one-off: today's reads added O1 to O5 and T5 to T8 to what the digest already held.
- Scope matters on a shared platform: two brands, different caps and refund rules (digest D6), and edition rollover (2026 texts next to 2027 texts). A fact needs brand, edition and validity dates. A pasted-documents assistant can mix them.
- The organiser's ticketing arm wants AI in support (digest S10), and a support assistant is unsafe while sources disagree. The gate is a legitimate precondition.

These are thin features. They justify a module, not a product.

---

## 9. Pilot metrics (definitions only, no targets)

1. Propagation lag: time from an approved change to the last listed surface updated, against a hand-timed baseline for the same kind of change.
2. Open contradictions between official surfaces per week, and median days to close.
3. Share of registered facts with a named owner and at least two mapped surfaces checked in the last 30 days.
4. Assistant: share of questions answered from approved facts without staff; share refused because sources conflict; wrong-answer rate on a labelled question set.
5. False-positive rate of conflict flags as judged by staff (my one-page run: 2 of 9).
6. Help-inbox contacts on the audited topics (refund hours, late fees, sales channels), before and after.
7. Stale third-party surfaces found per week (partner listings, app store text, campaign pages).

---

## 10. What would change the verdict

Towards build
- A measured cost: share of help-inbox contacts, complaints or refund disputes traced to conflicting information.
- A named operations owner who would start every change in the registry.
- Write access or an API from the ticketing operator or the website, so propagation is real.
- Published criteria that reward internal operations tools.

Towards do_not_build
- The organiser already runs a help desk with conflict checks, or the ticketing back-office already has a content module (the vendor's public site documents neither).
- Criteria weighted to audience-facing virality.
- Several teams announcing a festival assistant.

---

## 11. Sources

Date column: date shown on the page, or "n/d" when none. All retrieved 2026-11-25.

### Organiser and vendor pages

| URL | Type | Date | Opened |
|---|---|---|---|
| https://beach-please.ro/rules?lang=ro | official rules | n/d, no version | yes, two passes |
| https://beach-please.ro/refund-policy?lang=ro | official policy | n/d | yes |
| https://beach-please.ro/refund-policy?lang=en | official policy | n/d | yes |
| https://beach-please.ro/faq | official FAQ | n/d | yes |
| https://beach-please.ro/ | official homepage | n/d | yes |
| https://beach-please.ro/robots.txt | robots file | n/d | yes |
| https://beach-please.ro/sitemap_index.xml | sitemap index | lastmod 2026-11-25 | yes |
| https://beach-please.ro/sitemap.xml | sitemap | n/d | yes |
| https://tickets.beach-please.ro/en?year=2027 | ticket shop | n/d | yes, metadata only |
| https://apps.apple.com/ro/app/beach-please/id6517347898 | app store listing | version 2.0.7, 5 Nov | yes |
| https://play.google.com/store/apps/details?id=ro.beachplease.beachplease | app store listing | n/d | yes, title only |
| https://nibiru.net/ | official homepage | n/d | yes |
| https://nibiru.net/intrebari-frecvente | official FAQ | n/d | yes, questions only |
| https://nibiru.net/contact | official contact page | n/d | yes |
| https://nibiru.net/legal/regulament-campanie | campaign rules index | n/d | yes |
| https://nibiru.net/cariere/cto | job ad | n/d | yes |
| https://nibiru.net/article/eps-infrastructura-din-spatele-experientei-nibiru | official article | n/d (2026) | yes |
| https://nibiru.net/robots.txt | robots file | n/d | yes |
| https://nibiru.net/sitemap.xml | sitemap | n/d | yes, both parts |
| https://apps.apple.com/us/app/nibiru/id6787697821 | app store listing | n/d | yes |
| https://play.google.com/store/apps/details?id=com.nibiru.nibiru | app store listing | n/d | yes, title only |
| https://event-platform-systems.ro | vendor site | n/d | yes |
| https://event-platform-systems.ro/terms.html | vendor terms | in force from 23.03.2026 | yes, two passes, first 100,000 of 102,447 characters |

### Substitutes

| URL | Type | Date | Opened |
|---|---|---|---|
| https://www.intercom.com/help/en/articles/11394959-use-ai-powered-content-suggestions-to-improve-fin | vendor documentation | "Updated over 2 weeks ago" | yes |
| https://fin.ai/pricing | vendor pricing | n/d | yes |
| https://support.zendesk.com/hc/en-us/articles/10013995711386-About-admin-copilot | vendor documentation | n/d | yes |
| https://docs.ada.cx/docs/automation/glossary | vendor documentation | n/d | yes |
| https://forethought.ai/solutions/ai-powered-knowledge-base | vendor marketing | n/d | yes |
| https://help.getguru.com/docs/verifying-and-unverifying-cards | vendor documentation | n/d | yes |
| https://docs.kapa.ai/ | vendor documentation | n/d | yes |
| https://www.glean.com/product/overview | vendor marketing | n/d | yes |
| https://alhena.ai/blog/faq-conflict-detection-ai-knowledge-base/ | vendor blog | 2026-05-26, modified 2026-11-05 | yes |
| https://bloomfire.com/blog/conflicting-content-detection-guide/ | vendor blog | n/d | yes |
| https://shelf.io/ | vendor marketing | n/d | yes |
| https://www.salesforce.com/customer-stories/live-nation/agentic-guide-bottlerock-festival/ | vendor customer story | 2026-07-17 | yes |
| https://capacity.com/customer/festival-of-nations/ | vendor case study | n/d (footer 2026) | yes |
| https://www.ticketfairy.com/blog/beyond-chatbots-practical-ai-solutions-transforming-event-operations-in-2026.md | vendor blog | 2026-01-08, updated 2026-04-27 | yes |
| https://www.ticketfairy.com/event-operating-system | vendor product page | n/d | yes |
| https://www.ticketfairy.com/features/ai-ticket-concierge/sell-tickets-through-ai-assistants | vendor product page | n/d | yes |
| https://www.appmiral.com/ | vendor marketing | n/d | yes |
| https://leapevent.tech/gc/ | vendor marketing | n/d | yes |
| https://sched.com/ | vendor marketing | n/d | yes |
| https://www.festivalpro.com/ | vendor marketing | n/d | yes |
| https://woov.com/ | vendor site | n/a | no, connection refused |
| https://www.akeneo.com/akeneo-pim/ | vendor marketing | n/d | yes |
| https://www.salsify.com/pim | vendor marketing | n/a | no, 404 |
| https://www.salsify.com/ | vendor marketing | n/d | yes |
| https://www.sanity.io/ | vendor marketing | n/d | yes |
| https://www.contentful.com/ | vendor marketing | n/d | yes |
| https://www.acrolinx.com/ | vendor marketing | n/d | yes |
| https://help.siteimprove.com/support/solutions/articles/80000448335-introduction-to-policy | vendor documentation | modified 2026-10-15 | yes |
| https://help.siteimprove.com/support/solutions/articles/80000448332 | vendor documentation | n/d | no, search summary |
| https://visualping.io/ | vendor marketing | n/d | yes |
| https://distill.io/ | vendor marketing | n/d | yes |
| https://www.powerdms.com/ | vendor marketing | n/d | yes |
| https://www.atlassian.com/software/statuspage | vendor marketing and pricing | n/d | yes |
| https://notebooklm.google/ (redirects to https://notebook.google/) | vendor page | n/d | yes, title only, unusable |

### Seen in search results only, not opened

| URL | Type | Opened |
|---|---|---|
| https://www.usefini.com/guides/ai-knowledge-base-tools-detect-missing-stale-conflicting-content | vendor guide | no |
| https://myaskai.com/blog/best-ai-customer-service-knowledge-gap-detection-2026 | vendor blog | no |
| https://www.eesel.ai/blog/ai-knowledge-base-audit | vendor blog | no |
| https://www.zendesk.com/service/knowledge/ | vendor marketing | no |
| https://docs.ada.cx/mcp/tools/get-glossary-conflict-guide | vendor documentation | no |
| https://www.getguru.com/solutions/km-automation | vendor marketing | no |
| https://www.ticketfairy.com/blog/2025/10/19/festival-chatbots-and-virtual-assistants-enhancing-attendee-support-information/ | vendor blog | no |
| https://www.cvent.com/en/blog/events/event-chatbot | vendor blog | no |
| https://www.grip.events/products/ai-assistant | vendor product page | no |
| https://www.bizzabo.com/blog/bizzy-ai-attendee-copilot | vendor blog | no |
| https://help.eventsair.com/en/articles/14492811-can-i-add-an-attendee-assistant-chatbot-to-my-attendee-app | vendor documentation | no |

---

## 12. Searches run (8) and dead ends

Searches
1. AI support agent knowledge base "conflicting" content detection help center articles contradictions Intercom Fin Zendesk Ada Forethought
2. NIBIRU app Costinesti App Store Google Play aplicatie bilete (found nothing; the links were on the NIBIRU homepage)
3. festival AI assistant chatbot attendees FAQ answers official information platform venues events 2026
4. Zendesk knowledge base AI detect duplicate conflicting outdated articles help center content health (Zendesk domains)
5. knowledge conflicting contradictory duplicate articles detection AI agent (Ada and Forethought domains)
6. duplicate conflicting outdated knowledge detection verification answers sources disagree (Guru, Glean, Kapa domains; nothing for Glean or Kapa)
7. Siteimprove Policy feature create policy find pages containing text outdated content rules across website (Siteimprove domains)
8. asistent AI chatbot festival Romania participanti intrebari bilete UNTOLD Electric Castle iaBilet 2026 (nothing relevant; a null result, not proof of absence)

Dead ends
- woov.com refused the connection (as for an earlier agent).
- salsify.com/pim returned 404; the homepage was used.
- Both Google Play listings returned only the title.
- notebooklm.google redirected to notebook.google, which returned only a title; I could not document a notebook-style assistant from its own page.
- NIBIRU FAQ answers and the ticket shop are client-rendered; the fetch tool reads only questions and metadata.
- The ticketing vendor's site is a single page; nothing about features, clients, team or API.
- Glean and Kapa: only the overview and docs home were opened; deeper pages may describe features I did not see.
- Not opened: social-post approval tools, crisis-notification tools, Airtable and Notion product pages, any statute or ANPC source.
- Not tested: a full crawl, the English rules page, partner listings (Iabilet, eMAG), the account portal.
