# 20 · Industry research: Challenge 1, Fans & Audience

Run date: 2026-11-25. Research sub-agent notes for the HACKSTAGE analysis.
Scope: how labels, festivals, creator networks and film producers grow and understand an audience across streaming, short video, social, ticketing and cinema.

Reading rules for this file:
- "Opened: yes" means the page was fetched and read in this session. "Snippet only" means it was seen in a search result and NOT opened.
- Vendor pages are commercial claims. Living pages carry the date "retrieved 2026-11-25".
- Everything labelled "hypothesis" or "my inference" is not a sourced fact.
- No figure below is estimated by me. Where a page gave no figure, it says so.

## 0. Limits of this run (read first)

1. The WebSearch budget shared by all agents ran out after my 8th query. Five further queries were refused (MIDiA superfans, Luminate, Goldman Sachs Music in the Air, YOUROPE European Festival Report, Music Ally attribution). After that I could only open URLs I already had or that appeared on opened pages.
2. Consequence: the independent-evidence side is thin. IFPI, Goldman Sachs, Spotify Loud and Clear, IQ Magazine, Music Ally, Music Business Worldwide, Billboard and Variety were NOT read. Do not treat the absence of their findings here as absence of evidence.
3. The strongest part of this file is the reading of Romanian ticketing terms and of vendor pages (incumbents). The weakest part is quantified pain evidence.
4. About 60 tool calls were used (budget 30 to 45) because roughly 19 calls failed: refusals, redirects, timeouts, HTTP 403, empty JavaScript shells.

## A. Pains, tested against evidence

### A1. Artists and their teams are denied ticket-buyer data
- Who and when: artists, managers, labels. After on-sale and after the show, when they want to re-market the next tour or release.
- Today: they rely on social media and on repeated paid Meta spend to reach the same fans; data sharing is negotiated deal by deal; the US body NITO circulates a Data Share Agreement template.
- Evidence: guest op-ed by Tom Chauncey (NITO founding member, CEO of Partisan Arts). He writes that promoters, venues and primary ticketing companies put barriers between artists and their audiences and asks that data sharing become part of deal negotiations. It is an opinion piece: the money figures in it are illustrative and unsourced. http://news.pollstar.com/2026/03/31/nito-call-on-ticketers-to-share-buyer-data-with-artists-guest-post/
- Type: trade press (guest post by an advocacy body). Date: 2026-03-31. Opened: yes.
- Local relevance: plausible for the label and management side (artists touring through third-party promoters). The position is reversed for the group's own festivals, where the group is the organiser. Which ticketer the group uses is unknown to me.

### A2. Artists get only limited reporting; access needed legal compulsion in the US
- Who and when: artists and managers, after shows promoted or ticketed by Live Nation.
- Today: limited sales reporting from ticketer or promoter; separate tools to collect fan contacts (the article names Bandsintown; check whether Hypebot is affiliated with Bandsintown before relying on that line).
- Evidence: the proposed Live Nation / US Department of Justice settlement would require Live Nation, at an artist's request, to provide purchaser information for that artist's shows, under a DOJ-approved NDA. The clause applies only if the settlement is approved; the trial was ongoing at the time. https://www.hypebot.com/live-nation-settlement-transparency-clause-is-a-win-for-artists.md
- Type: trade press. Date: 2026-03-18. Opened: yes.
- Local relevance: no direct effect in Romania. It shows the issue is structural and contractual, not a missing-software problem.

### A3. iaBilet: organiser access to buyer contacts is conditional; marketing consent is collected for iaBilet
- Who and when: festival and concert organisers selling through iaBilet. At on-sale and when re-marketing after the event.
- Today: organiser account with sales statistics for own events; buyer contacts possibly accessible under a GDPR agreement; promotion through iaBilet's paid placement.
- Evidence, privacy policy (controller: IA BILET S.R.L.): buyer data is disclosed to organisers when tickets are nominal (entry formalities), to let the buyer access the venue or solve a booking problem, and when the buyer asks to link purchases to an operator's loyalty programme. In those cases organisers process the data as independent controllers under their own policy. Marketing consent (newsletter, email, SMS) is described only for iaBilet's own communications. No passage says buyer data is passed to organisers for marketing. https://www.iabilet.ro/privacy/ro/
- Evidence, organiser terms: section 9.2 says buyer contact data may be accessible to the organiser under GDPR agreements between iaBilet and the organiser; an organiser cannot see buyers of other organisers' events while iaBilet sees all. Section 9.3: each organiser sees sales statistics for its own events. Section 7.9: a paid promotion tool called Spotlight gives priority placement, labelled as promoted. Section 8.3: an organiser can also sell on its own website after integrating iaBilet's technical solution. Data fields, export format, API and marketing use are not specified. No commission rate is published. https://pages.iabilet.ro/policies/iabilet/termeni-si-conditii-organizatori/ro-RO?application=iabilet-ro
- Evidence, buyer terms: iaBilet describes itself as an intermediary selling on behalf of the organiser; the organiser issues the invoice (sections 2.1, 15.11, 16.3). For two named venues, name, phone and email are passed to the venue (14.6). https://pages.iabilet.ro/policies/iabilet/termeni-si-conditii/ro-RO?application=iabilet-ro
- Type: official documents. Date: retrieved 2026-11-25, none of the three documents shows a date or version. Opened: yes (all three).
- Local relevance: high if any group event sells through iaBilet (not verified here).
- My inference, to verify with counsel: if the buyer's marketing consent names only the ticketer, the organiser needs its own opt-in or another documented legal basis before emailing buyers. That is a legal and contractual constraint a hackathon tool cannot remove.

### A4. bilete.ro and Entertix: public policies do not name organisers as recipients
- Who and when: organisers selling through bilete.ro or Entertix. Before signing and after the event.
- Today: real-time sales reports and statistics from the ticketer; marketing packages in the ticketer's own channels.
- Evidence: both privacy policies name PLG ROMANIA S.R.L. as controller. bilete.ro lists as recipients IT providers and processors, contracting parties acting as associated operators, a company it collaborates with to offer a service, the payment processor, an insurer, gambling operators and authorities. Event organisers are not named. Marketing: explicit consent for PLG's own messages, plus personalised offers to existing customers on legitimate interest, covering own or third-party partner products. https://www.bilete.ro/info/despre-noi/privacy-policy/
- Entertix: partner companies (payment, courier, marketing or joint-offer partners) may receive data under confidentiality; organisers are not named; newsletter only with explicit consent and it is PLG's own newsletter. https://www.entertix.ro/politica-confidentialitate.html
- Entertix organiser page: ticketing consultancy, a basic marketing package in Entertix channels, access control, real-time sales reports and statistics. No commission, no statement on access to buyer data, no named clients. https://www.entertix.ro/servicii-organizatori.html
- Type: official documents plus one vendor page. Date: retrieved 2026-11-25, no document date shown. Opened: yes (all three).
- Local relevance: plausible, both are Romanian ticketers. Actual organiser contracts may grant more than the public policy says: unknown.

### A5. LiveTickets: terms silent on organiser data, sales page promises a customer database
- Who and when: clubs and smaller organisers. At on-sale and after the event.
- Today: real-time financial, demographic and access reports; the ticketer sends its own promotional SMS and email on an opt-out basis.
- Evidence, terms: LiveEvents is the trade name of S.C. Flow Concept SRL; it issues tickets in the organiser's name; the organiser issues invoices to business buyers; the document does not say which buyer data the organiser receives, nor in which capacity; LiveEvents may send promotional offers for other events, with unsubscribe. https://www.livetickets.ro/help/termeni-si-conditii
- Evidence, organiser page: as tickets sell, the organiser gets access to its customer database; real-time reports; Facebook page shop; custom ticket site; free scanner app. Export of buyer lists is not described. The scale claims on the page are small (over 100 organisers, over 120,000 tickets, over 300 events in two years), so the page may be old. https://www.livetickets.ro/vinde-bilete
- Snippet only, not opened: the LiveTickets FAQ reportedly says the company will not sell or transfer buyers' data to other entities. https://www.livetickets.ro/help/intrebari-frecvente
- Type: official document plus vendor page. Date: retrieved 2026-11-25. Opened: yes (terms and organiser page).
- Local relevance: Romanian provider aimed at clubs and smaller events; relevance to a large festival group unknown.

### A6. Eventim.ro (NOT opened, snippet only)
- The data protection page timed out three times. The search snippet says: data is sent to organisers when needed for seat assignment or to solve a request; for name-printed tickets Eventim acts as the organiser's processor and the organiser's notice applies; Eventim is an intermediary selling on behalf of the organiser; data is not sold. An older security page reportedly still cites the pre-GDPR law. https://www.eventim.ro/help/data-protection/
- A page called FanReport exists on eventim.ro (https://www.eventim.ro/campaign/fanreport); content not read.
- Opened: no. Needs a manual read.

### A7. Organisers lean on the ticketer's email marketing and may not be able to export their buyers
- Who and when: venues and independent promoters, during the sales cycle and after events.
- Today: use the ticketing provider's email tool; ask the ticketer for the data.
- Evidence: partner content written by two Leap Event Technology executives after the BIGSOUND conference. Claims: not all ticketing companies want to share data even with their own clients; organisers should test access, usability and permanence of their data; many venues rely on the ticketer's email marketing. Only number: 63 per cent of Australians aged 16 to 25 agree live music matters (The Push, Young Australians' Music Audiences Report 2026, as cited by the article). https://www.bandt.com.au/stop-selling-tickets-start-building-audiences-what-bigsound-taught-us-about-the-reality-of-live-event-marketing/
- Type: commercial claim (vendor-authored partner content). Date: 2026-10-27. Opened: yes.
- Local relevance: consistent with what the Romanian terms leave open, but the source is a ticketing vendor and Australian.

### A8. Audience data scattered across systems
- Who and when: promoters, venues, event organisers, in all phases.
- Today: not described by the source. Per-platform dashboards plus spreadsheets is my assumption, not sourced.
- Evidence: a trade-show editorial says audience information sits in ticketing systems, venue apps, payment providers, social platforms, streaming services, loyalty programmes, sponsors and technology vendors, and that no single organisation holds the complete picture. No practitioner is quoted, there are no numbers, and the piece promotes three exhibitors. https://iseurope.org/news/owns-fan
- Type: other (trade-show editorial). Date: 2026-06-29. Opened: yes. Evidence quality: weak.
- Supporting signal: Tradable Bits and OpenStage both sell a single fan view built from several systems (see B), which shows vendors treat this as a paid problem.
- Local relevance: plausible for a group spanning label, festivals, creator network and film; not evidenced for it.

### A9. Platform signals do not predict commitment
- Who and when: label marketers and artist teams, during campaigns and when sizing demand before an on-sale.
- Today: they read follows, likes, subscriptions, email opens, purchases, waitlist and presale sign-ups as proxies for fandom.
- Evidence: MIDiA analyst Tatiana Cirisano writes that social followings do not reliably predict ticket sales, that songs can reach millions of TikTok views without listeners knowing the artist, and that streaming grows while its link to commitment weakens. She recommends measuring relationships over time and outcomes (for example attending several concerts) rather than single actions. Commentary; the one MIDiA data point referenced has no sample or year. https://www.midiaresearch.com/blog/when-the-math-stops-mathing-fandom-signals-in-the-agentic-ai-era
- Type: other (analyst commentary). Date: 2026-10-15. Opened: yes.
- Local relevance: plausible for a label with short-video-driven releases; no Romanian data seen.
- Why it matters for the challenge: this is the documented form of "did the short-video push move streams or tickets". The documented problem is signal reliability, not the absence of a dashboard.

### A10. Presale and waitlist sign-ups polluted by bots and AI agents
- Who and when: promoters and artist teams, before on-sale.
- Today: presale registration tools; Laylo lists broker prevention as a feature (https://laylo.com/).
- Evidence: the same MIDiA post, citing Billboard, reports that a 5,000-seat RAYE show drew 1.8 million presale sign-ups, with hundreds of thousands of fake registrations created by AI agents for ticket brokers. The year of the show is not stated in what I read. https://www.midiaresearch.com/blog/when-the-math-stops-mathing-fandom-signals-in-the-agentic-ai-era
- Type: other (analyst commentary citing trade press). Date: 2026-10-15. Opened: yes (Billboard original not opened).
- Local relevance: unknown. Could matter for high-demand festival on-sales; no Romanian case seen.

### A11. Short-video discovery is said to lead to streaming; public evidence stops before ticket or cinema conversion
- Who and when: label and film marketers, during a release or pre-release push.
- Today: not described.
- Evidence: Luminate landing page for its report on how US audiences find music, movies and TV on short-form video. Findings listed without figures: for some audiences social is on par with or close behind streaming services as a discovery source; the effect is stronger for Gen Z; frequent moviegoers discover films on social at higher rates than average viewers; music discovery on social leads to off-platform streaming. Nothing on conversion to ticket purchase or cinema attendance. Full report gated behind a form. https://luminatedata.com/reports/how-u-s-audiences-find-music-movies-and-tv-shows-on-short-form-video-platforms/
- Type: independent study, landing page only. Date: unknown (file path suggests 2026-10). Opened: yes (landing page), report not read.
- Local relevance: US survey; transfer to Romania unknown.

### A12. Cost is the top deterrent to live attendance
- Who and when: festival and concert promoters, at pricing and on-sale.
- Evidence: Luminate Live Music 2026 landing page says cost remains the top deterrent to attendance, though the share of people citing it is decreasing. No percentages on the page; report gated. https://luminatedata.com/reports/live-music-2026/
- Type: independent study, landing page only. Date: unknown (file name suggests 2026-06). Opened: yes (landing page).
- Local relevance: unknown for Romania; useful when judging on-sale conversion.

### Pains from the brief that I could NOT evidence in this run
- Release-week and on-sale coordination: no opened source describes how teams actually run it (spreadsheet, chat group, PDF). The Luminate release-strategies landing page only lists rollout case studies (variants and deluxe editions, surprise drops) without figures. https://luminatedata.com/reports/release-strategies-music-ftv-2026/ Status: unevidenced, not disproved.
- Superfan monetisation: no independent 2026 figure opened (Goldman Sachs, MIDiA paid reports and IFPI not read). MIDiA's October 2026 posts on fan archetypes and live innovation are clients-only. https://www.midiaresearch.com/blog Products already exist (see B: OpenStage paid memberships, Spotify Fan Support, Laylo drops).
- Converting attention into owned contacts: evidenced only as opinion (A1) and as vendor positioning (Laylo, OpenStage, Tradable Bits, Bandsintown).
- Film and cinema audience data: no independent source opened. Only the usheru vendor page (see B).

## B. Incumbent tools (all vendor pages retrieved 2026-11-25)

| Tool | Covers (per its page) | Visibly does not cover | Public pricing | Named users | Romania or CEE sign | Opened |
|---|---|---|---|---|---|---|
| Chartmetric https://chartmetric.com/pricing | Cross-platform artist analytics (Spotify, YouTube, TikTok, Instagram, Apple Music, SoundCloud, Amazon Music, Shazam, Deezer, Beatport, JioSaavn), playlists, audience data, CSV export, report centre, Flow AI agent, MCP included in every plan | No ticket-sales data, no fan email or SMS contacts, no CRM on the pricing page | Manager $40/mo (10 artists), Premium $117/mo (14M+ artists), Ultra $150/mo, Flow AI $60/mo, Day Pass $30, Research Pass $70. Bundle prices shown as payable yearly | No customer logos on the page | None | yes |
| Soundcharts https://soundcharts.com/pricing | Audience insights, chart and playlist positions, radio airplay, alerts and reports. PRO adds TikTok charts, streaming charts, rankings of artists, festivals and venues, API access, MCP server. Data shares to S3, BigQuery, ClickHouse | No fan contacts, no CRM; ticketing only as links in event data; radio country coverage not stated | $10/mo 1 artist; $49/mo 10 artists; PRO $129/mo unlimited artists; API from $50/mo; data shares from $2,000/mo; 2 months free on annual billing | None shown | None | yes |
| Laylo https://laylo.com/ | Drop and RSVP pages, sign-up through Instagram comments and DMs, scheduled SMS, email and DM, segmentation by location and purchase history, on-sale notifications, presave; integrations with Shopify, Spotify, DICE, Set.live, Merchtable, Posh, Tixr with ticket and merch revenue tracking; AI agents; broker prevention | No streaming analytics; SMS country coverage not stated; no Romanian ticketer in the integration list | Premium features from $25/mo plus messaging | UMG, Sony Music, WME, UTA, Wasserman, AWAL shown; artists incl. Sabrina Carpenter, Fred again.., Rosalia; CRSSD Fest | EMEA graphic says it works in the visitor's region; no country named | yes |
| Audience Republic https://www.audiencerepublic.com/ | CRM for live events: ticket-buyer segmentation, presale registration, waitlists, competitions, email and SMS with ticket-sales attribution, audience sync to Meta, Google and TikTok ads, automation. Integrations: Eventbrite, AudienceView, Ticketmaster, Ticketek, Moshtix, Universe, Megatix, Eventix, DICE, Tixr, Humanitix, Ticket Tailor, TicketSpice, Leap | No Romanian ticketer in the list; no streaming analytics | Not shown on the home page | Beyond The Valley, Lost Paradise, Secret Sounds, Desert Hearts, Lindisfarne Festival; claims 1,000+ customers and 200,000+ events | None | yes |
| Hive https://www.hive.co/ | Email and SMS CRM for venues, promoters, festivals: ticketing sync (Ticketmaster, AXS, Eventbrite, Eventim, Etix, TIXR, Saffire, DICE, Universe, TicketWeb, Ticketsauce, vivenu), 30+ segmentation filters, presale registration, contests, Drops, automations, campaign-to-ticket-revenue reporting, AI marketing assistants | No streaming or social analytics; no Romanian ticketer named | Not shown on the home page | ASM Richmond, Vibra Urbana, SCHEELS Arena, Yoshi's; claims 1,600+ customers | None stated. Eventim integration listed; whether it covers Eventim.ro is unknown | yes |
| Tradable Bits https://tradablebits.com/ | Fan data platform (Vancouver): 50+ engagement templates to collect first-party contacts, one fan view from connected systems, ads and messaging reporting, attribution through ticketing integrations (Ticketmaster, Front Gate, Eventbrite, Universe), Spotify, Meta, TikTok, Shopify, Salesforce, Mailchimp, Klaviyo | No pricing; no Romanian ticketer among logos; regions not stated | Not shown | Live Nation, Danny Wimmer Presents, BMG, Euroleague, OCESA, MLSE | None stated | yes |
| OpenStage https://www.openstage.live/ | Fan relationship platform: one Fan Profile from streaming, ticketing, merch, social and site; email, SMS, push; Ticket Unlocks (invite-only on-sales), pre-saves, free and paid memberships, Fan Pass; analytics, API, webhooks, MCP connection for AI assistants | Prices and integration list not on the home page; attribution method not described | Plans Build and Legendary, prices on another page (not opened) | Showcases Paul McCartney, Radiohead, Oasis, YUNGBLUD; managers from Modest!, Ignition; claims 35+ million fans | None stated | yes |
| Linkfire https://www.linkfire.com/pricing | Smart links (release, pre-release, bio, tickets), retargeting pixels, ad conversion tracking, email collection, streaming insights, location analytics; raw export on Premium; API on Enterprise | No ticket-sale attribution described; no SMS | Pro $27/mo ($21 billed yearly), Teams $55/mo ($45 billed yearly), Premium and Enterprise custom | Logos: Warner Music, Universal Music, Apple Music | None | yes |
| Feature.fm https://www.feature.fm/pricing | Smart links, pre-saves, contests, fan email collection, pixels for TikTok, Meta, Google, Snapchat, email sync to Mailchimp and ActiveCampaign (Pro) | No ticket-sale tracking; no SMS marketing; conversion tracking only for merch stores and select partners; access to collected emails capped on lower plans | Free; Basic $8/mo; Artist $19/mo; Pro Artist $39/mo | None named on the page | None | yes |
| Bandsintown for Artists https://www.artist.bandsintown.com/ | Tour-date publishing and syndication to major platforms, automated tour marketing, automatic collection of fan contacts; claims 80+ ticketing integrations | Page does not state contact export, channels, analytics or ticket-sale tracking | Sign up free; no paid prices on the page | Claims 700,000+ artists and teams; shows Chappell Roan, Coldplay, SZA | Not stated | yes |
| Spotify for Artists https://artists.spotify.com/features | First-party: audience Segments, release engagement, listener conversion, Fan Study; Campaign Kit (Marquee, Showcase, Discovery Mode, playlist pitching), Countdown Pages, Clips, Canvas, merch, concert listings and ticket selling, Fan Support tips | Page mentions no fan contact details, no export, no off-platform data (TikTok, ticketing) | Not stated on the features page | n/a | Not stated | yes |
| usheru https://www.usheru.com/ | Film and cinema: movie sites with auto-populated showtimes and a ticketing widget, distribution analytics, showtimes monitor, test screenings, engagement tools for distributors and venues | No pricing; no CRM named; no explicit campaign-to-ticket attribution; no country list; Romania not mentioned | Not shown | StudioCanal, Altitude Film, Tobis Film, Avalon, German Films, NL Film Fonds, National Film Centre of Latvia | Latvia client named; Romania not mentioned | yes |
| Romanian ticketers' organiser back-offices: iaBilet, LiveTickets, Entertix (URLs in A3 to A5) | iaBilet: sales statistics per event, paid Spotlight placement, own-site sales integration. LiveTickets: real-time financial, demographic and access reports, customer database, scanner app, custom ticket site. Entertix: real-time sales reports and statistics, marketing packages, consultancy | No streaming or social data; buyer export format, pixels and organiser marketing consent not described publicly | No commission rates published on the pages opened | LiveTickets names Murmur, Bipolar, Mioritmic, Interval and others | Romanian companies: IA BILET S.R.L., S.C. Flow Concept SRL, PLG ROMANIA S.R.L. (bilete.ro and Entertix name the same controller) | yes |
| Generic option: platform dashboards + spreadsheet + email tool | Per-platform stats from Spotify for Artists, YouTube Studio, TikTok; weekly roll-up in a shared sheet; email list fed by link sign-ups; ticketer back-office for sales | No identity join across platforms, no ticket-sale attribution, manual copy work | YouTube Studio and TikTok for Artists pages NOT verified today | n/a | n/a | no |

NOT verified today (do not rely on my memory of them): Viberate (HTTP 403), Songstats (HTTP 403), Seated (HTTP 403), TikTok for Artists (empty page shell), Community, Fave, DICE partner tools, YouTube Studio (not attempted).

Novelty kill list for the analyst (idea on the left, existing product on the right):
- One dashboard for an artist across streaming and social: Chartmetric, Soundcharts.
- Ask your music data in natural language, or an AI agent over analytics: Chartmetric Flow AI and MCP in every plan (https://chartmetric.com/pricing); Soundcharts MCP server in PRO (https://soundcharts.com/pricing); OpenStage MCP connection (https://www.openstage.live/); Hive AI marketing assistants (https://www.hive.co/); Laylo AI agents (https://laylo.com/).
- Presale registration, waitlist and on-sale SMS reminders: Laylo, Hive, Audience Republic, OpenStage Ticket Unlocks.
- Attribute an email, SMS or ad campaign to ticket revenue: Audience Republic, Hive, Laylo (through integrations), Tradable Bits.
- Pre-save plus email capture plus retargeting pixel: Feature.fm, Linkfire.
- Fan club or superfan membership with a pass: OpenStage (free and paid memberships, Fan Pass); Spotify Fan Support for tips.
- One fan profile across ticketing, merch, streaming and social: OpenStage, Tradable Bits.
- Film site with showtimes and ticket links: usheru.

## C. The uncomfortable question: is a configured existing tool enough?

Part that IS covered by configuring tools a team likely has or can buy this week:
- Weekly reach and growth view for a roster: Chartmetric Manager ($40/mo for 10 artists) or Soundcharts ($49/mo for 10 artists, $129/mo unlimited) with CSV export or API into a shared sheet. Both now ship an MCP server, so a chat layer over the data exists out of the box. https://chartmetric.com/pricing https://soundcharts.com/pricing
- Per-platform depth: Spotify for Artists already gives Segments, release engagement and listener conversion. https://artists.spotify.com/features
- Release funnel: Feature.fm or Linkfire give pre-save, email capture, pixels and link analytics for $0 to $55 per month. https://www.feature.fm/pricing https://www.linkfire.com/pricing
- Festival or tour on-sale capture: a Laylo drop page with SMS and email reminders (from $25/mo plus messaging), or the ticketer's own newsletter and paid placement. https://laylo.com/
- Sales monitoring: the ticketer back-office already shows real-time sales and scan reports (LiveTickets, Entertix, iaBilet, see A3 to A5).
- Release-week checklists: a Notion, Asana or Monday template. I found no evidence that this is a painful gap.

Part that is NOT covered by configuration:
- Joining ticket buyers to listeners or followers. Platform dashboards show aggregates only (the Spotify page mentions no fan contact details), and Romanian ticketer terms make organiser access to contacts conditional or leave it undefined (A3 to A6). This is a contract and consent problem first, a software problem second.
- Romanian ticketing integrations. None of the CRM pages I opened (Audience Republic, Hive, Laylo, Tradable Bits) names iaBilet, bilete.ro, Entertix or LiveTickets. A spreadsheet import is the only route visible from public pages, and the export format of those ticketers is not published.
- Causal measurement of a creator or short-video push. Tools give time series and last-click or integration-based attribution. MIDiA's point (A9) is that views and follows do not reliably predict ticket sales. A sheet can compare the week after a push with a baseline, but none of the opened pages claims a holdout or incrementality method (hypothesis: not offered).
- A group-level view across label, festivals, creator network and film. The opened products are artist-centric (analytics), ticket-centric (event CRMs) or cinema-centric (usheru). None spans all four.

What an idea must show to survive this test: it uses data the group demonstrably controls (its own platform accounts, its own opt-in lists, its own-site ticket shop or lawful exports), it works with the Romanian ticketer actually in use, and it reports an outcome KPI rather than another reach number.

## D. KPIs practitioners use (source in brackets)

Attested on opened pages:
- Streaming: audience segments, release engagement, listener conversion (Spotify for Artists features page).
- Cross-platform: followers and listeners per platform, chart positions, playlist positions, radio airplay, TikTok chart position (Chartmetric, Soundcharts pricing pages).
- Link funnel: link visits, click-through to service, pre-saves, emails collected, pixel conversions, location (Linkfire, Feature.fm pricing pages).
- Owned audience: subscriber growth, presale registrations, waitlist size, SMS and email sign-ups (Hive, Laylo, Audience Republic pages).
- Ticketing: ticket revenue attributed to each email, SMS or ad campaign (Hive, Audience Republic, Laylo pages); real-time sales and takings, demographic and access-scan reports (LiveTickets, Entertix, iaBilet).
- Commitment: repeat attendance and behaviour over time rather than single follows or views (MIDiA, 2026-10-15).
- Signal hygiene: share of presale sign-ups that are fake or automated (MIDiA citing Billboard, 2026-10-15).

Proposed by me for judging a pilot (not from a source):
- Organiser-owned marketing opt-ins captured per 1,000 ticket buyers or per 1,000 link visits.
- Presale sign-up to purchase conversion, after removing duplicate and automated sign-ups.
- Hours of staff time to produce the weekly cross-platform report, before and after.
- Stream change in the 7 days after a creator push against the prior 4-week baseline for the same track, with a comparable untouched track as control.

## E. Open gaps (hypotheses; absence of results is weak evidence)

1. Hypothesis: no international fan CRM integrates Romanian ticketers. Basis: four integration lists checked (Audience Republic, Hive, Laylo, Tradable Bits), none names iaBilet, bilete.ro, Entertix or LiveTickets. Unknown: whether those ticketers expose an export or API at all.
2. Hypothesis: an organiser-owned consent capture around the ticket (after purchase or on site) is missing in practice, because the stated marketing consent at iaBilet covers iaBilet only. Counter: Laylo, OpenStage or Tradable Bits forms can already do this; the only new part would be the local fit.
3. Hypothesis: no product gives one audience view across label, festival, creator network and film. Counter: the legal basis for joining identities across group companies is unverified and may be the real blocker.
4. Hypothesis: incrementality testing for creator or short-video pushes is not offered by the tools opened. Not confirmed against vendor documentation.
5. Hypothesis: cinema showtimes and ticket-link coverage for Romania is missing; the usheru page names no Romanian client or coverage. One page only.
6. Hypothesis: SMS reach in Romania from US fan CRMs is uncertain; Laylo's page names no countries.
7. Not found: any practitioner description of release-week or on-sale coordination practice. Unevidenced in this run.
8. Not found: an independent 2026 figure on superfan monetisation. The sources that would hold it were not opened.

## Sources

| # | URL | Publisher | Type | Date | Opened |
|---|---|---|---|---|---|
| 1 | http://news.pollstar.com/2026/03/31/nito-call-on-ticketers-to-share-buyer-data-with-artists-guest-post/ | Pollstar News (guest post, NITO) | trade press | 2026-03-31 | yes |
| 2 | https://www.hypebot.com/live-nation-settlement-transparency-clause-is-a-win-for-artists.md | Hypebot | trade press | 2026-03-18 | yes |
| 3 | https://iseurope.org/news/owns-fan | Integrated Systems Europe | other (trade-show editorial) | 2026-06-29 | yes |
| 4 | https://www.iabilet.ro/privacy/ro/ | IA BILET S.R.L. | official document | retrieved 2026-11-25 | yes |
| 5 | https://pages.iabilet.ro/policies/iabilet/termeni-si-conditii/ro-RO?application=iabilet-ro | IA BILET S.R.L. | official document | retrieved 2026-11-25 | yes |
| 6 | https://pages.iabilet.ro/policies/iabilet/termeni-si-conditii-organizatori/ro-RO?application=iabilet-ro | IA BILET S.R.L. | official document | retrieved 2026-11-25 | yes |
| 7 | https://www.bilete.ro/info/despre-noi/privacy-policy/ | PLG ROMANIA S.R.L. | official document | retrieved 2026-11-25 | yes |
| 8 | https://www.entertix.ro/politica-confidentialitate.html | PLG ROMANIA S.R.L. | official document | retrieved 2026-11-25 | yes |
| 9 | https://www.entertix.ro/servicii-organizatori.html | PLG ROMANIA S.R.L. | commercial claim | retrieved 2026-11-25 | yes |
| 10 | https://www.livetickets.ro/help/termeni-si-conditii | S.C. Flow Concept SRL | official document | retrieved 2026-11-25 | yes |
| 11 | https://www.livetickets.ro/vinde-bilete | S.C. Flow Concept SRL | commercial claim | retrieved 2026-11-25 | yes |
| 12 | https://www.eventim.ro/help/data-protection/ | Eventim.ro SRL | official document | retrieved 2026-11-25 | no (timeout, snippet only) |
| 13 | https://www.bandt.com.au/stop-selling-tickets-start-building-audiences-what-bigsound-taught-us-about-the-reality-of-live-event-marketing/ | B&T (partner content, Leap Event Technology) | commercial claim | 2026-10-27 | yes |
| 14 | https://www.midiaresearch.com/blog/when-the-math-stops-mathing-fandom-signals-in-the-agentic-ai-era | MIDiA Research | other (analyst commentary) | 2026-10-15 | yes |
| 15 | https://www.midiaresearch.com/blog | MIDiA Research | other (blog index) | retrieved 2026-11-25 | yes |
| 16 | https://luminatedata.com/reports/ | Luminate | other (report index) | retrieved 2026-11-25 | yes |
| 17 | https://luminatedata.com/reports/how-u-s-audiences-find-music-movies-and-tv-shows-on-short-form-video-platforms/ | Luminate | independent study (landing page) | unknown | yes, report gated |
| 18 | https://luminatedata.com/reports/release-strategies-music-ftv-2026/ | Luminate | independent study (landing page) | unknown | yes, report gated |
| 19 | https://luminatedata.com/reports/live-music-2026/ | Luminate | independent study (landing page) | unknown | yes, report gated |
| 20 | https://yourope.org/ | YOUROPE | other (association home page) | retrieved 2026-11-25 | yes |
| 21 | https://chartmetric.com/pricing | Chartmetric | commercial claim | retrieved 2026-11-25 | yes |
| 22 | https://soundcharts.com/pricing | Soundcharts | commercial claim | retrieved 2026-11-25 | yes |
| 23 | https://laylo.com/ | Laylo | commercial claim | retrieved 2026-11-25 | yes |
| 24 | https://www.audiencerepublic.com/ | Audience Republic | commercial claim | retrieved 2026-11-25 | yes |
| 25 | https://www.hive.co/ | Hive | commercial claim | retrieved 2026-11-25 | yes |
| 26 | https://tradablebits.com/ | Tradable Bits | commercial claim | retrieved 2026-11-25 | yes |
| 27 | https://www.openstage.live/ | Openstage | commercial claim | retrieved 2026-11-25 | yes |
| 28 | https://www.linkfire.com/pricing | Linkfire | commercial claim | retrieved 2026-11-25 | yes |
| 29 | https://www.feature.fm/pricing | Feature.fm | commercial claim | retrieved 2026-11-25 | yes |
| 30 | https://www.artist.bandsintown.com/ | Bandsintown | commercial claim | retrieved 2026-11-25 | yes |
| 31 | https://artists.spotify.com/features | Spotify | platform documentation | retrieved 2026-11-25 | yes |
| 32 | https://www.usheru.com/ | usheru | commercial claim | retrieved 2026-11-25 | yes |
| 33 | https://www.rollingstone.com/music/music-features/concert-rights-as-a-fan-data-sharing-surveillance-1234777970/ | Rolling Stone | press report | unknown | no (redirect to paid gateway) |
| 34 | https://globalmusicreport.ifpi.org/ | IFPI | independent study | unknown | no (title only) |
| 35 | https://artists.tiktok.com/ | TikTok | platform documentation | retrieved 2026-11-25 | no (title only) |
| 36 | https://www.viberate.com/pricing/ , https://songstats.com/ , https://www.seated.com/ | vendors | commercial claim | retrieved 2026-11-25 | no (HTTP 403) |

Seen only as search snippets, NOT opened (use as leads, not as evidence): Ticket Fairy blog on data ownership for festival producers; vivenu blog on data sovereignty; Tixly blog on who owns audience data; Ticketmaster business page saying partner fan data stays the client's property; Eventbook.ro privacy policy (promoter may request extra data); Mera World Music policy (phone number used only by its ticketing partner Eventbook); Transylvania Open policy (data collected indirectly from partners after ticket purchases); LiveTickets FAQ.

## Queries run

Executed (8):
1. iaBilet politica de confidentialitate date personale organizator eveniment transmitere date cumparatori
2. ticketing data ownership promoters festivals "customer data" who owns ticket buyer data IQ Magazine 2026
3. iabilet.ro termeni si conditii politica confidentialitate organizator date personale (restricted to iabilet.ro)
4. bilete.ro OR entertix.ro OR livetickets.ro OR eventim.ro politica de confidentialitate organizatorul evenimentului primeste datele cumparatorilor
5. bilete.ro politica de confidentialitate date personale organizator (restricted to bilete.ro)
6. entertix politica de confidentialitate date personale organizator eveniment (restricted to entertix.ro)
7. livetickets politica de confidentialitate organizator date personale cumparator (restricted to livetickets.ro)
8. eventim.ro protectia datelor organizator transmitere date personale (restricted to eventim.ro)

Refused, shared search budget used up (5):
9. MIDiA Research 2026 superfans fandom fragmentation report labels "superfan" monetisation findings
10. Luminate 2026 report superfans short-form video TikTok streaming correlation discovery findings
11. Goldman Sachs "Music in the Air" 2026 superfan monetisation opportunity estimate
12. YOUROPE European Festival Report 2026 ticket sales audience data challenges festivals survey
13. Music Ally label marketers data scattered dashboards "release week" campaign reporting spreadsheet TikTok streams attribution 2026

## Dead ends

- WebSearch refused from query 9 onward (shared limit). Not worked around.
- Eventim.ro data protection page: three timeouts on two URLs.
- HTTP 403 on Viberate, Songstats, Seated.
- IFPI Global Music Report microsite and TikTok for Artists returned only a page title.
- Rolling Stone feature redirected to a paid gateway for automated readers (tollbit); not followed.
- Luminate reports are gated behind a contact form; only landing pages were read. I did not submit the form.
- YOUROPE home page: no link to the European Festival Report; it announces a planned 3F Guide to Fair Ticketing and surveys feeding the annual report.
- MIDiA posts on fan archetypes and live innovation (October 2026) are clients-only.
- One page carried text aimed at automated readers: the Hypebot markdown page includes navigation lines telling the reader to fetch its content index. Ignored. No other opened page contained instructions addressed to an AI.
- First iaBilet URL guess (/termeni-si-conditii/) returned 404; the working addresses are /terms/ro/ and /terms/organizers.
