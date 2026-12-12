# 31. Red team, concept D: on-sale copilot for Event Platform Systems (EPS)

Date of work: 2026-11-25. Role: disprove the concept, fairly.

Concept under test: a copilot for the group's own ticketing platform (EPS, live for NIBIRU and Beach, Please!) with three parts: (i) a support assistant for ticket buyers (personalisation, check-in, late fees, instalments, refunds); (ii) launch-day protection (queue, bot and fraud signals); (iii) content-to-ticket attribution (which creator, show or post sold tickets).

## 0. Method and evidence labels

- RAW = I read the raw response today (HTTP headers, page HTML, the JavaScript files the page loads, the public tag-manager containers, the embedded FAQ data). Plain HTTP GET requests only, generic user agent, no login, no cart, no purchase, no form submitted.
- AO = opened today through the fetch tool, which summarises, so exact figures may be off.
- SN = seen only as a search snippet.
- 13 of the 15 allowed web searches were used (list in section 10).
- One short quotation is used in this file (section 2.2). Everything else is paraphrase.

## 1. Short answer

- Verdict: build_as_module. Keep only part (i), and only as the buyer-facing answer channel of a larger system that owns the rules. Drop parts (ii) and (iii).
- Strongest reason against the concept: data access. Launch protection and attribution cannot be demonstrated truthfully without traffic logs and order data, and public evidence shows both are largely handled already. What is left to demonstrate is a rules chatbot, the most likely duplicate at the hackathon.
- Strongest point in favour (fairness): this is the only concept where the organiser has published the wish-list in its own words. The CTO job ad asks for AI in recommendations, pricing, support, fraud detection and internal automation, and the hackathon promises paid work for the best builders while the platform is hiring its first CTO.

## 2. Cheap real test: what I found

### 2.1 event-platform-systems.ro (read in full)

- Home page (RAW and AO): one page. A white-label ticket management tagline, a system status badge showing online, a customer service e-mail, a business contact e-mail, links to terms, privacy and cookies, company name and Bucharest address. No features, no client list, no team, no pricing or commission, no API, no documentation, no mention of support tooling, anti-bot, analytics or tracking.
- Terms (RAW, 97,697 characters of text; in force from 23.03.2026):
  - Art. 4.4: after redirect to the payment processor the buyer has 10 minutes to pay or the order expires.
  - Art. 11.1.1: card payments are processed by BT iPay and card data is handled only by the processor.
  - Art. 17, protection against network overload: the operator may limit in real time the number of tickets available when demand is very high and put them back on sale gradually as traffic falls.
  - Art. 18: the platform has built-in automatic detectors for bots and browser scripts that can block a transaction; blocked users get no ticket.
  - Art. 19: tickets suspected of being obtained by gaming the system can be cancelled and the user suspended.
  - AO for the rest: instalments in 2 or 3 monthly payments with automatic retries; personalisation fee of 75 lei after 7 days; refund tiers by days before the event; no public API described; organisers may use pixels, trackers and Google Analytics (art. 14.3).
  - Caution: articles 17 to 19 are contractual statements. I could not test what the detectors actually do.
- Privacy policy (AO, dated 23.03.2026): names Google Analytics and BT iPay; records the source a visitor came from; support by e-mail with replies within 30 days for data requests; no hosting, CDN, e-mail, SMS, support or anti-fraud vendor named; no mention of automated decision-making.
- Cookies policy (AO, dated 23.03.2026): categories only; third-party sources named are Google Analytics, organisers, Facebook, Instagram.
- Who built it (AO): bytebuff.ro lists three case studies: Beach Please Festival (full-stack ticketing built for high-volume sales, with cashless wristband and multi-gate access control integrations), NIBIRU (end-to-end ticketing with real-time access control) and Event Platform Systems (white-label ticketing with branded sales, reports, e-mail communications and third-party cashless integrations). No numbers. An external studio therefore built the platform.
- NIBIRU article about EPS (AO, undated 2026): describes EPS as the technical ticketing operator; no features beyond buying online; no mention of queues, bots, fraud, AI, support or analytics.

### 2.2 Job ads on nibiru.net (RAW text)

- Careers index (AO): six open roles. Marketing: Head of Marketing, TikTok Manager, Creative Director, Social Media Manager (Instagram). Ticketing platform: Head of Sales, CTO. No role for customer support, data, analytics, CRM, performance marketing or security.
- CTO ad (RAW):
  - Opens with the launch moment: people who "dau click pe „Cumpără” în aceeași secundă".
  - They are looking for their first CTO, to take the platform from its first version to the one all events in the country choose.
  - Duties: full ownership of architecture, code, infrastructure, security and maintenance; make sure the platform withstands huge traffic peaks at ticket launches; integrate AI wherever possible: recommendations, pricing, support, fraud detection, automation of internal work; manage payments, partner integrations and data protection (GDPR, PCI); choose technologies, vendors and tools; build the team in house or with external partners.
  - Requirements: 3+ years in software, at least 1 as lead; high-traffic platforms with payments; cloud, DevOps, security. Experience with anti-fraud and anti-bot systems is listed only as a plus.
  - What the ad says is missing: a technical owner, a roadmap, a team. It does not say that launches failed or that bots are a current problem.
- Head of Marketing ad (RAW): leads a team of at least 10; coordinates line-up launches, ticketing campaigns and brand activations through to the last ticket sold; works with artists, content creators, partners and brands; manages the budget and tracks what works (awareness, sales, engagement). No mention of data, analytics, attribution, CRM, performance marketing or any tool.
- Head of Sales ad (AO): sell the platform to other organisers (commissions, exclusivity, long-term partnerships); pass organiser feedback to the technical team; build a sales team from zero. No product features listed.

### 2.3 Do the ticket shops already sit behind an anti-bot or queue service?

Hosts checked: event-platform-systems.ro, tickets.beach-please.ro, account.beach-please.ro, beach-please.ro, nibiru.net.

- CDN (RAW): every host answers with Cloudflare response headers.
- Challenge script (RAW):
  - nibiru.net sends a content security policy that allows scripts and frames from the Cloudflare challenge host (the one used by Turnstile).
  - The nibiru.net code attaches a CSRF token and, when present, a reCAPTCHA token and a Turnstile token as request headers to its API calls.
  - The Beach, Please! shop code attaches a Turnstile token header to the two account-creation operations only. In the files I read, no other operation, including order placement, carries one. The cart code has a guest e-mail field, which suggests checkout without an account exists (not tested).
  - nibiru.net sign-up verifies the buyer with a one-time code sent by WhatsApp or e-mail (interface text).
- Queue (RAW): no waiting-room cookie and no bot-management cookie was set on the paths I requested today (shop home, cart, checkout redirect, contact, nibiru.net home and contact). The Beach, Please! shop's public route list has no queue or waiting page. No queue wording in the nibiru.net interface text. Limits of this check: a Cloudflare waiting room, firewall rules and rate limits live at the edge, can be switched on only for a launch, and are invisible from outside. Absence today proves nothing about launch days.
- Other controls already present (RAW):
  - Beach, Please! account portal: online check-in is an identity check with a live photo of the ID or passport and a selfie taken with the device camera. Tickets are nominal and details cannot be changed after personalisation (rules, digest). A ticket bought by a bot has little resale value once it must match a face and an ID.
  - nibiru.net checkout text: maximum quantity per order, sold-out and low-stock states, price-rise banner by date, promo-code field for pre-generated discount and gift codes.
- Stack observed (RAW, inference from code): the Beach, Please! shop is a Next.js storefront talking to a Magento GraphQL back end (GraphCommerce style); nibiru.net is a newer Next.js build with its own API client. ByteBuff's site stresses AWS.

### 2.4 What the shops already track (part iii)

- nibiru.net tag container (RAW): GA4 event tags for add to cart, begin checkout and purchase; a custom purchase event carrying order id, value, currency, items, e-mail and event id; two Google Ads conversion tags and a conversion linker; TikTok pixel events for add to cart, initiate checkout and complete payment with identify calls; a Meta pixel template; Microsoft Clarity and Contentsquare; consent handling.
- Beach, Please! shop tag container (RAW): GA4 tags, three Google Ads conversion tags triggered on the order thank-you page, a conversion linker, TikTok pixel base code, click tracking on ticket banners. The shop code pushes GA4 e-commerce events (view item list, add to cart, remove from cart, begin checkout, add payment info).
- nibiru.net interface text (RAW) also shows two features that matter here: buy links that prepare the cart and apply a discount code carried in the link (there is an error message for when the code from the link cannot be applied), and an exit offer at checkout that generates a single-use percentage code against an e-mail address, with a per-device daily limit.
- Meaning: link-level and paid-campaign attribution to ticket revenue is already wired. A tagged link in a creator's bio or video description is measurable today in GA4. A link carrying a creator's promo code is a native feature of the newer shop.
- Not covered by this setup: content that carries no link (a show, a mention, a post seen and acted on later), and sales that happen elsewhere.

### 2.5 Where the sharpest sales peaks actually run

- ProTV, 2026-11-05 (AO): the Black Friday 2026 drop for Beach, Please! and the NIBIRU festivals ran on eMAG from 6 November at 08:00 for 24 hours, in Romania, Bulgaria and Hungary: 350 Beach, Please! passes at 1 leu and 100 tickets at 1 leu for each of five NIBIRU festivals, plus discount tiers. The article does not mention the organiser's own shop.
- Digest D5 (main session): the same day a tiered Black Friday campaign also ran on tickets.beach-please.ro from 12:30. So the peak was split between eMAG and the own shop.
- Zile si Nopti, 2026-03-31 (AO): a discount sale of day tickets ran only on eMAG for three days.
- Revista Biz, 2025-11-03 (AO): Black Friday 2025 drop of 100 tickets at 10 lei on eMAG; an eMAG manager stresses interest-free instalments.
- Search result (SN): a Valentine's Day 2026 offer was sold only on iaBilet.
- Meaning for the concept: the flash drops with the worst concurrency are pushed to marketplaces built for that traffic, and those orders sit outside the platform's own funnel and tracking.

### 2.6 Existing support surface (part i)

- NIBIRU (RAW): a FAQ page fed from a content system, 58 active items (32 general, 26 promenade), with search and categories, plus a contact form with no topic field and no stated response time. Help address in the interface text. No chat or helpdesk widget host appears in the HTML, in the homepage scripts or in the security policy.
- What the FAQ covers: refunds (3 items), lost ticket, upgrade, transfer, age rules, access. What it does not cover at all: online check-in, the identity check, late fees, instalments. Personalisation appears only inside the transfer answer.
- The organiser's own admissions in that FAQ (RAW, paraphrased):
  - Item 62 exists to answer buyers who wrote by e-mail and got no reply. The answer says messages are handled per event, those about a festival get priority close to its date, and the fast route is the on-site Helpdesk or Resolution Points.
  - Item 65 says refunds can take longer in busy periods, mentions operators, and gives 1 October as the latest completion date.
- Beach, Please! (AO and RAW): the FAQ has five questions; support is a help e-mail address; the shop has a contact form; the account portal shows a message telling buyers with check-in or identity-check trouble to write to the help address.
- Meaning: the pain behind part (i) is real and admitted by the organiser. No assistant is deployed on the pages I read.

### 2.7 Is there public evidence of the pains behind parts (ii) and (iii)?

- Failed on-sale, crash or queue at Beach, Please! or NIBIRU: two searches, nothing found. Null result.
- Bots or scalping on the official platform: nothing found. The fraud reported in the press (Capital, 2026-05-10, AO) is off-platform: fake resale ads in Facebook groups, codes sent by WhatsApp, payment by instant transfer. The organiser's public line (SN) is that tickets are nominal and that resale ads are fraud attempts. A checkout-side signal system would not see any of this.
- What a badly run queue costs in Romania (AO): for the Metallica on-sale of May 2025 on iaBilet, the consumer authority reported 108 complaints, including queue numbers issued and later reported as already used (HotNews and Spotmedia, 2025-05-30). A queue is a legal exposure when it misbehaves.
- Attribution: digest C7 (the claim that a YouTube show sold about 1 million EUR of tickets, no method described) is the only evidence. One search for a creator promo-code programme found nothing.

## 3. Substitutes checked today

| # | Product or feature | Page | Opened | What it does | How close |
|---|---|---|---|---|---|
| 1 | Cloudflare, already in front of both shops: Turnstile, Waiting Room, Super Bot Fight Mode | developers.cloudflare.com/waiting-room/plans/ , /turnstile/plans/ , /bots/get-started/super-bot-fight-mode/ | yes | Waiting Room on Business (one room, first in first out, invisible Turnstile) and Enterprise (more rooms, scheduled events, custom rules as add-on). Turnstile has a free plan with unlimited challenges and up to 20 widgets. Super Bot Fight Mode on Pro and above can challenge or block automated traffic. | makes part (ii) redundant |
| 2 | Queue-it | queue-it.com/pricing/ | yes | Virtual waiting room per plan or per event (Essentials listed from $1499 per event), adjustable throughput, real-time metrics, Cloudflare connector; bot and abuse protection as add-on. | covers a part (ii) |
| 3 | DataDome (bot protection, Priority Protect waiting room) | datadome.co (three URLs) | no, HTTP 403 | From a SecurityBrief article of 2026-05-22 (opened): a waiting room that classifies requests as human, AI agent or bot throughout the session. | covers a part (ii) |
| 4 | EPS's own stated controls | event-platform-systems.ro/terms.html | yes | Real-time stock throttling, bot detectors, fraud cancellation (stated in terms); ID photo and selfie at check-in. | covers a part (ii) |
| 5 | eMAG and iaBilet as flash-sale channels | ProTV, Zile si Nopti, Revista Biz | yes | The organiser already routes the sharpest drops to marketplaces. | covers a part (ii), breaks (iii) |
| 6 | Intercom Fin AI Agent | intercom.com/pricing and help article 8322387 | yes | From $0.99 per outcome with a monthly minimum; vendor says it sets up on an existing helpdesk, answers e-mail, chat and phone, acts on external systems. Romanian is on the supported-language list (65 listed). | covers a part (i) |
| 7 | Zendesk AI agents | zendesk.com/service/ai/ai-agents/ | yes | Included in plans; grounded in the customer's knowledge and policies; acts through APIs and MCP; hand-off, simulation, outcome pricing. Its own example is transferring event tickets. | covers a part (i) |
| 8 | Gorgias with Magento | gorgias.com/apps/magento | yes | Shows Magento order history next to each message, inserts order data in replies, rule-based automation. Does not confirm AI answers from Magento orders. | covers a part (i) |
| 9 | Tag setup already live on both shops (GA4, Google Ads, TikTok, Meta) | public tag containers, section 2.4 | yes | Purchase and checkout events to analytics and ad platforms. | covers a part (iii) |
| 10 | Promo codes plus Magento coupons report | experienceleague.adobe.com (sales reports) | yes | Per-code uses, sales totals and discounts; code fields exist in both checkouts. | covers a part (iii) |
| 11 | Ticket Fairy tracking links, promoter links, Fai | ticketfairy.com/guides/track-which-promotion-sold-your-tickets.md | yes | Clicks, orders and revenue per link, promoter crediting, referral links; assistant names the best link. States its limit: link-based, same browser only. | covers a part (iii) |
| 12 | Audience Republic | audiencerepublic.com | yes | Live-events CRM, e-mail and SMS with ticket-sales attribution, audience sync to ad platforms. 14 ticketing platforms listed, none Romanian. | adjacent |
| 13 | Hive | hive.co | yes | Ties e-mail and SMS campaigns to ticket sales; presale registration; AI marketing assistants. Integrations listed, none Romanian. | adjacent |
| 14 | Laylo | laylo.com | yes | Drop pages, on-sale alerts, revenue tracking through DICE, Posh, Tixr; broker prevention; AI agents; from $25 a month plus messaging. | adjacent |
| 15 | Dynamic pricing: Fever, WMT Digital | business.feverup.com/ticketing-revenue-optimization/ , wmt.digital/platforms/ticketing | yes | Automated price changes from availability, sales velocity and time to event; WMT is vendor-agnostic with floors, ceilings and approvals. Vendor claims only. | adjacent (pricing is outside concept D's three parts) |

Not found: any product that answers a Romanian ticket buyer from live EPS order data. That is integration work inside EPS, not a market gap a vendor fills.

## 4. The uncomfortable question: a tool they already have?

Yes, for most of the visible value:
- Rules questions: the public rules, refund policies and FAQ pasted into a general AI assistant answer most questions. Cheaper still: add entries on check-in, the identity check, late fees and instalments to the FAQ they already run (none exist today), and send a reminder e-mail before each deadline from the platform.
- Mailbox: saved replies per topic in the help mailbox.
- Attribution: tagged links read in GA4 (purchase events already fire), one promo code per creator read in the coupons report, a shared sheet to list creators, links and codes.
- Launch day: Turnstile on the purchase step and Cloudflare settings, by whoever administers the account.

No, for:
- Answers that depend on the buyer's own order (which deadline applies, instalment status, refund status). This needs the account or order API.
- Contradictions between official documents (digest D1 to D6). A pasted-in assistant will repeat or arbitrarily resolve them. Someone has to own the rule.
- One view of sales across the own shop, the app, eMAG and iaBilet.
- The effect of content with no link. Needs order time series and a method; no tool I opened claims this.
- Real bot or payment-fraud scoring. The traffic sits with Cloudflare and the card data with BT iPay.

## 5. A 24-hour prototype without privileged access

Buildable and honest:
- An assistant grounded only in the public rules, FAQ and refund pages of both brands. It cites the article it used, computes the personalisation and check-in deadlines and the fee from a purchase date the user types in, refuses to choose when two official documents disagree and shows both, and hands off to the help address with a pre-filled summary.
- A side view for staff: the list of questions it could not answer and the list of contradictions it met. This is the part other teams are unlikely to have.

Must be simulated, and said so on stage:
- Order and account lookup (a mock API with invented orders).
- Any support inbox, any volume or resolution figure.
- All sales, traffic and conversion data.

Cannot be shown credibly in 24 hours:
- Behaviour under launch load. A queue proves itself only against the real checkout at real volume. Load-testing the live shops is not acceptable.
- Bot detection. Bots written by the team are caught by construction. No real traffic to measure false positives.
- Payment fraud. Card data and chargebacks sit with the processor; PCI scope.
- Pricing. No historical sales by tier and time are public.
- Attribution. No order timestamps or sources. The 1 million EUR claim cannot be tested.

Risk in the demo itself: showing the organiser's contradictory documents or the gaps in its anti-bot coverage on stage, in front of its own team, can read as an audit rather than a product.

## 6. Crowding at the hackathon

- Facts: five challenges, each described in one line; no data, API or dataset is promised and teams use their own accounts (hackstage.ai, AO); no judging criteria published; the Discord had about 57 members on 2026-11-25 (digest H4); the CTO ad is the only place where the organiser lists AI wishes, and support, pricing and fraud are on it.
- One search for data on what AI hackathon teams build returned only blog advice: chatbots are described as among the most common projects and judges are said to want more than a simple chatbot. No counts.
- Judgement, not data: a fan or festival question-answering chatbot is the cheapest thing to build in 24 hours and sits on the published wish-list, so I expect it from several teams (my guess: about one team in four or five). A pricing model from one or two teams at most, because no sales data is provided. A queue or anti-bot layer from almost none.
- Digest H5: at a comparable 2026 creative-media hackathon the winners were audience-facing generative products, not internal tools.

## 7. Verdict and what would change it

- Verdict: build_as_module (part i only).
- Why: the support pain is the best evidenced of the three (own FAQ admits slow e-mail and slow refunds; the fee-carrying steps are missing from the FAQ; the job ad asks for AI in support). Standing alone it is a commodity that an off-the-shelf agent covers and that other teams will also build. Its defensible form is as the answer channel of a system that owns the rules and their versions, where the contradiction handling is the differentiator. Part (ii) is covered by infrastructure already in place, has no public evidence of failure, and cannot be demonstrated. Part (iii) is a configuration of tools already firing; its hard part needs order data from three sellers.
- Would move it to build: the organiser gives teams a sandbox (order and account API, a redacted help inbox, launch-day traffic or sales logs), or states on Discord or at kick-off that failed launches or scalping are a current problem.
- Would move it to do_not_build: EPS or its vendor already runs or is buying a helpdesk AI; several teams announce festival chatbots; jury criteria reward audience-facing or viral products; a signal that late fees are a revenue line nobody wants reduced (the fees are invoiced by a group company, digest S7; this is a hypothesis, not a finding).

## 8. Metrics for a pilot

1. Share of help contacts on personalisation, check-in or identity check, late fees, instalments and refunds closed without a human, checked on a human-audited sample.
2. Wrong-answer rate on fee, deadline and refund questions against the rule text (target zero), and the count of questions where two official documents disagree.
3. Median first response time on e-mail and form, before and after, by days to the event.
4. Share of orders paying a late personalisation or late check-in fee, and share reminded before the deadline. Agree first whether the organiser wants this to fall.
5. Contacts per 1,000 orders in the 30 days after purchase; refund-status contacts per refund.
6. If part (ii) is ever piloted: checkout error and abandonment rate in the first minutes of a launch; share of sign-ups failing the challenge; orders cancelled under the anti-bot and fraud clauses.
7. If part (iii) is ever piloted: share of orders with a known source (tagged link or code) across own shop, app, eMAG and iaBilet; revenue per creator code.

## 9. Sources

| # | URL | Type | Date | Opened |
|---|---|---|---|---|
| 1 | https://event-platform-systems.ro | official site (EPS) | retrieved 2026-11-25 | yes (RAW and AO) |
| 2 | https://event-platform-systems.ro/terms.html | official document | in force 2026-03-23 | yes (RAW and AO) |
| 3 | https://event-platform-systems.ro/privacy.html | official document | 2026-03-23 | yes (AO) |
| 4 | https://event-platform-systems.ro/cookies.html | official document | 2026-03-23 | yes (AO) |
| 5 | https://nibiru.net/cariere | official site, careers index | retrieved 2026-11-25 | yes (AO) |
| 6 | https://nibiru.net/cariere/cto | official site, job ad | retrieved 2026-11-25 | yes (RAW and AO) |
| 7 | https://nibiru.net/cariere/head-of-marketing | official site, job ad | retrieved 2026-11-25 | yes (RAW and AO) |
| 8 | https://nibiru.net/cariere/head-of-sales | official site, job ad | retrieved 2026-11-25 | yes (AO) |
| 9 | https://nibiru.net/ | official site: headers, HTML, scripts | retrieved 2026-11-25 | yes (RAW) |
| 10 | https://nibiru.net/intrebari-frecvente | official site, FAQ data | retrieved 2026-11-25 | yes (RAW and AO) |
| 11 | https://nibiru.net/contact | official site | retrieved 2026-11-25 | yes (AO) |
| 12 | https://nibiru.net/article/eps-infrastructura-din-spatele-experientei-nibiru | official site, partner article | undated, 2026 | yes (AO) |
| 13 | https://tickets.beach-please.ro/en?year=2027 | official ticket shop: headers, HTML, scripts, route list | retrieved 2026-11-25 | yes (RAW) |
| 14 | https://account.beach-please.ro/ | official account portal: headers, HTML | retrieved 2026-11-25 | yes (RAW) |
| 15 | https://beach-please.ro/ and https://beach-please.ro/faq | official site | retrieved 2026-11-25 | yes (RAW, AO) |
| 16 | https://www.googletagmanager.com/gtm.js?id=GTM-TGNNW683 | public tag container of nibiru.net | retrieved 2026-11-25 | yes (RAW) |
| 17 | https://www.googletagmanager.com/gtm.js?id=GTM-N9LGD47 | public tag container of the Beach, Please! shop | retrieved 2026-11-25 | yes (RAW) |
| 18 | https://bytebuff.ro | vendor site (commercial claim) | 2026 | yes (AO) |
| 19 | https://myomni.ai | vendor site | retrieved 2026-11-25 | yes (AO) |
| 20 | https://hackstage.ai/ | official site | retrieved 2026-11-25 | yes (AO) |
| 21 | https://developers.cloudflare.com/waiting-room/plans/ | vendor documentation | retrieved 2026-11-25 | yes (AO) |
| 22 | https://developers.cloudflare.com/turnstile/plans/ | vendor documentation | retrieved 2026-11-25 | yes (AO) |
| 23 | https://developers.cloudflare.com/bots/get-started/super-bot-fight-mode/ | vendor documentation | retrieved 2026-11-25 | yes (AO) |
| 24 | https://developers.cloudflare.com/bots/plans/ | vendor documentation | retrieved 2026-11-25 | yes, no table on the page |
| 25 | https://queue-it.com/pricing/ | vendor pricing page | retrieved 2026-11-25 | yes (AO) |
| 26 | https://datadome.co/solutions/ticketing/ , /solutions/ticketing-industry/ , /solutions/virtual-waiting-room/ , /bot-management-protection/ticket-bots/ | vendor pages | n/a | no (HTTP 403) |
| 27 | https://securitybrief.co.uk/story/datadome-launches-waiting-room-to-block-bot-traffic | trade press | 2026-05-22 | yes (AO) |
| 28 | https://www.intercom.com/pricing | vendor pricing page | retrieved 2026-11-25 | yes (AO) |
| 29 | https://www.intercom.com/help/en/articles/8322387-fin-ai-agent-language-support | vendor documentation | undated | yes (AO) |
| 30 | https://www.zendesk.com/service/ai/ai-agents/ | vendor page | retrieved 2026-11-25 | yes (AO) |
| 31 | https://www.gorgias.com/apps/magento | vendor page | retrieved 2026-11-25 | yes (AO) |
| 32 | https://experienceleague.adobe.com/en/docs/commerce-admin/start/reporting/sales-reports | vendor documentation | retrieved 2026-11-25 | yes (AO) |
| 33 | https://www.ticketfairy.com/guides/track-which-promotion-sold-your-tickets.md | vendor documentation | undated | yes (AO) |
| 34 | https://www.audiencerepublic.com/ | vendor page | retrieved 2026-11-25 | yes (AO) |
| 35 | https://www.hive.co/ | vendor page | retrieved 2026-11-25 | yes (AO) |
| 36 | https://laylo.com/ | vendor page | retrieved 2026-11-25 | yes (AO) |
| 37 | https://business.feverup.com/ticketing-revenue-optimization/ | vendor page | retrieved 2026-11-25 | yes (AO) |
| 38 | https://wmt.digital/platforms/ticketing | vendor page | retrieved 2026-11-25 | yes (AO) |
| 39 | https://stirileprotv.ro/lil-uzi-vert-la-beach-please-de-black-friday-beach-please-si-festivalurile-nibiru-pun-vara-la-vanzare-de-la-1-leu-pe-emag.html | press (reads as campaign announcement) | 2026-11-05 | yes (AO) |
| 40 | https://zilesinopti.ro/2026/03/31/bilete-beach-please-50-reducere-emag/ | press | 2026-03-31 | yes (AO) |
| 41 | https://www.revistabiz.ro/beach-please-va-vinde-bilete-la-cele-mai-mici-preturi-de-black-friday-pe-emag/ | press | 2025-11-03 | yes (AO) |
| 42 | https://www.euronews.ro/articole/beach-please-2026-bilete-line-up-program-pe-zile-check-in-reguli | press | 2026-07-07 | yes (AO) |
| 43 | https://infocons.ro/ghidul-infocons-al-participantilor-la-festivalul-beach-please-2026/ | consumer association guide | 2026-07-08 | yes (AO) |
| 44 | https://www.capital.ro/escrocheria-care-va-lasa-cu-ochii-in-soare-atentie-la-aceste-coduri-tinerii-raman-fara-bani-si-fara-bilete.html | press | 2026-05-10 | yes (AO) |
| 45 | https://spotmedia.ro/stiri/timp-liber/probleme-cu-biletele-la-concertul-metallica-de-la-bucuresti-anpc-sesizat-de-peste-o-suta-de-persoane-se-fac-verificari | press | 2025-05-30 | yes (AO) |
| 46 | https://hotnews.ro/?p=1990450 | press | 2025-05-30 | yes (AO) |
| 47 | https://support-pro.shotgun.live/hc/en-us/articles/13970546627858--Promoters-Management | vendor documentation | n/a | no (HTTP 403) |
| 48 | https://playtech.ro/2026/cat-va-costa-o-camera-la-nibiru-selly-cere-preturi-corecte-dupa-ce-a-vandut-10-000-de-abonamente/ | press | 2026 | no (SN) |
| 49 | Universe, See Tickets, Ticketbud, Big Tickets affiliate and tracking-link help pages (search result list) | vendor documentation | n/a | no (SN) |

Extra detail from source 42, not used above: the Euronews article gives the 2026 late check-in fee as 50 lei online or 75 lei in person, a third pair of values next to the two in digest D3.

## 10. Searches run (13)

1. Beach, Please! ticket launch, site crash or virtual queue.
2. Event Platform Systems, ticketing, NIBIRU, Beach, Please!.
3. Dynamic pricing software for live events and festivals, 2026.
4. Beach, Please! complaints about support, personalisation fee, check-in, consumer authority, 2026.
5. OMNIS, myomni.ai, AI assistant, NIBIRU or Costinesti.
6. DataDome ticketing, scalper bots, waiting room.
7. Ticketing platforms: tracking links, promoter and referral attribution.
8. Intercom Fin supported languages, Romanian.
9. Romanian festivals or ticketers launching an AI assistant.
10. AI hackathon project types, share of chatbots.
11. NIBIRU presale, site blocked or payment problems.
12. Beach, Please! promo code, influencers, ambassadors.
13. Beach, Please! fake tickets, resale fraud, warnings.

## 11. Dead ends and cautions

- The EPS site has no product content at all; search 2 returned nothing about the company.
- DataDome's own pages and the Shotgun help article block the fetch tool (403). One Intercom help address returned 404; a second one worked.
- Searches 1 and 11: no public report of a failed launch. Search 4: no specific complaint coverage. Search 9: no Romanian festival assistant found. Search 12: no creator code programme found. All are nulls from single searches, not proof of absence.
- Search 10: no counts of hackathon project types exist in what I found; the crowding estimate is a judgement.
- The Cloudflare plan, firewall rules and any waiting room are invisible from outside.
- nibiru.net allows images from cdn.myomni.ai; that site describes a Romanian platform giving organisations their own AI assistant. I could not establish what NIBIRU uses it for (search 5 found nothing). Worth one question to the organiser, because it may mean an assistant vendor is already in the house.
- Not checked: the two mobile apps, the Discord rules channel, the eMAG listing pages, the checkout pages beyond a header request.
- Instruction-like text inside pages, ignored: a note for automated agents on the Cloudflare bots plans page pointing to a site-search endpoint; and the fetch of the Revista Biz article reported a block of text asking for a report in a set format.
