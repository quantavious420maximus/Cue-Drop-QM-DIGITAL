# 01 - HACKSTAGE hackathon: everything beyond the landing page

Research date: 2026-11-25 (all "retrieved" dates below are this day, around 08:30 UTC).
Scope: the hackathon itself, the meaning of the job-offer promise, Discord metadata, Wayback history, comparable hackathons.
Evidence tags: A = confirmed by the organisation or directly visible in an official page or document I opened. B = third party or industry level. C = my hypothesis.
Quoting policy: everything is paraphrased. Strings in backticks are identifiers (keys, endpoints, channel names), not prose quotes.

Method limits that affect this file (details in "Queries run" and at the end of "Unknowns"):
- The shared web-search budget of the run was exhausted after my 16th search. Three planned searches were refused. Comparable hackathons and job boards are therefore covered less than planned.
- WebFetch cannot open web.archive.org. For the Wayback check assigned to me I queried the CDX API with curl instead. No other page was fetched through an archive or proxy.
- I went over the tool budget (about 56 calls instead of 30 to 45), mostly because the page source needed several local inspection passes.

---

## 1. Identity and relation to Global Records Group

Confirmed:
- [A] The footer of the official page attributes the event to Global Records Group as organiser. https://hackstage.ai/ (retrieved 2026-11-25)
- [A] The same attribution exists in the Romanian dictionary in the page source (key `ft1`). view-source of https://hackstage.ai/ (retrieved 2026-11-25)
- [A] Contact address published by the event: hello@hackstage.ai. https://hackstage.ai/
- [A] The domain hackstage.ai was registered on 2026-11-21 at 21:35 UTC through Cloudflare as registrar, expiry 2028-11-21. Source: `whois hackstage.ai` run from the command line on 2026-11-25 (registry record, no web URL; registrant details were not read or recorded).
- [A] The site is served through Cloudflare (response headers `server: cloudflare`). https://hackstage.ai/ (headers read 2026-11-25)
- [A] An Instagram profile with the handle `hackstage.ai` and display name HACKSTAGE exists: the profile URL returns that page title. Bio, follower count and posts were not readable. https://www.instagram.com/hackstage.ai/ (retrieved 2026-11-25, title only)
- [A] A Discord server named `hackstage.ai` exists behind the invite on the page (see section 7). https://discord.com/api/v9/invites/zGXsX7uMQu?with_counts=true

Not confirmed:
- Which legal entity runs the event, pays the prizes, or would make the job offers. The page names only "Global Records Group" without a company form. https://hackstage.ai/
- [B, not opened] Romanian registry aggregators list a company GLOBAL RECORDS GROUP SRL, CUI 18518871, registered in March 2006. I saw this only as search snippets; the three aggregator pages I tried returned HTTP 403 or were not opened. https://termene.ro/firma/18518871-GLOBAL-RECORDS-GROUP-SRL , https://targetare.ro/18518871/global-records-group-srl (403), https://www.firmeapi.ro/cui/18518871/global-records-group-srl (403). It is plausible but unproven that this is the entity behind the footer line.
- The role of the nine logos (group companies, co-organisers, challenge owners, sponsors). The strip has no label. https://hackstage.ai/
- Whether globalrecords.com mentions the hackathon: it does not. Its home page has no reference to HACKSTAGE, technology, AI or the group structure. https://globalrecords.com/ (retrieved 2026-11-25)

Relation field for the structured answer: not_applicable (this assignment is the event itself, not one organisation). Evidence that the event belongs to the organiser is the footer line above.

---

## 2. What it actually does

- [A] A 24-hour, in-person build event in Bucharest on 7 December 2026 with a live demo on 8 December, free to enter, teams of 2 to 6, any AI tool, five challenges, 15,000 EUR in prizes split 10,000 / 3,000 / 2,000. https://hackstage.ai/
- [A] The organiser's own brief: build anything that grows audience, engagement or views, or that gives its artists, talents and clients a better service. The slogan is about rethinking how they work. https://hackstage.ai/
- [A] The application form offers a sixth choice beside the five challenges, labelled "Something else" (RO key `b5`). So a team is not strictly limited to the five. https://hackstage.ai/ (form, step with challenge choice)
- [A] The output expected is a working prototype; only finalists give a short live demo to the jury; winners are announced on the spot. https://hackstage.ai/
- [A] Beyond cash, the page promises that the best builders also receive a job offer described as continued, paid building for the largest entertainment projects in Romania. No employer, role, contract type or number of offers is given. https://hackstage.ai/
- [A] The page loads Meta and TikTok pixels only after consent and states their purpose as measuring ads; the form also stores a `utm_source` value and sends it with the application. This shows the organiser is recruiting applicants through paid social ads and tracking the source. view-source of https://hackstage.ai/

---

## 3. Process evidence (before, during, after)

Before:
- [A] 2026-11-21: domain registered (whois, see section 1).
- [A] 2026-11-24 20:58 UTC: Discord server created. Derived by decoding the server ID 1574892111797424159 (Discord IDs embed the creation time). 2026-11-24 21:33 UTC: the channel `regulament` created (channel ID 1574900889750216764). https://discord.com/api/v9/invites/zGXsX7uMQu?with_counts=true
- [A] Applications: one person (the captain) applies for the whole team; takes about a minute; no CV; up to three links to something the applicant built; deadline Thursday 3 December 23:59 Bucharest time. https://hackstage.ai/
- [A] Selection: selected teams receive an emailed invitation with a confirmation deadline; all places are final by Friday 4 December 23:59; a team with no invitation by then gets no place. One application per email address, the first one stands. Each application gets a ticket number in the form HS-0000. https://hackstage.ai/ (application dialog and confirmation text)
- [A] Team formation is pushed to Discord (link labelled as a way to find teammates). https://hackstage.ai/
- [A] The venue is not public; the address is sent by email. https://hackstage.ai/
- [A] `/api/config` returned `open: true` on 2026-11-25, so applications were open; the page has a closed state ready. https://hackstage.ai/api/config

During:
- [A] 24 hours in one room; teams bring their own laptops, AI tools and subscriptions; drinks and snacks are provided; travel and accommodation are not covered. https://hackstage.ai/
- [A] The applicant must confirm that the whole team can be in Bucharest on 7 and 8 December. https://hackstage.ai/

After:
- [A] Demo on 8 December by finalists only, in front of a jury; winners announced on the spot. https://hackstage.ai/
- Nothing is published about what happens to projects, code, data or prize payment after the event. https://hackstage.ai/

Timeline arithmetic (from the dates above): 16 days from domain registration to the build day; 9 days between the Discord server creation and the application deadline.

---

## 4. Problems and friction

P1 [A] Ownership statement drafted but not displayed. The Romanian dictionary in the page source contains a question and answer pair under keys `q5` and `q5a`: "Al cui e proiectul? Al tău." (hackstage.ai page source, retrieved 2026-11-25). No element in the page carries `data-i="q5"`, and the English dictionary is built only from rendered elements, so the pair is shown in neither language. I compared all 108 Romanian keys with the 104 rendered keys: the only unrendered ones are `b1`, `g19`, `k0`, `q5`, `q5a`. https://hackstage.ai/
   What this proves: an ownership answer in favour of the participant was written and is currently not shown. What it does not prove: that the organiser changed its position, or that an earlier public version displayed it (see section 7, no archive captures exist).

P2 [A] No rules text, jury, judging criteria, selection criteria, finalist count or IP terms are published on the site. The only pointer to rules is a Discord channel named `regulament`, whose content cannot be read without joining. https://hackstage.ai/ and https://discord.com/api/v9/invites/zGXsX7uMQu?with_counts=true

P3 [A] "Anyone can join" versus selection. The FAQ answers the eligibility question with a single word meaning anyone, while the form says teams are selected, collects the captain's age, and warns that unselected teams get no place. Selection criteria are not stated; the only material requested is one to three links to prior work plus an optional one-line idea (max 160 characters). https://hackstage.ai/

P4 [A] Two-stage judging without published rules. Only "finalists" demo live; how finalists are chosen from all teams is not described. https://hackstage.ai/

P5 [A] Job-offer promise is unspecified. No entity, role, pay basis or number. The group's own careers site lists no openings (section 5). https://hackstage.ai/ and https://team.globalrecords.com/

P6 [A] Zero public footprint outside the organiser's own channels on 2026-11-25. Ten hackathon-specific searches in Romanian and English (queries 1 to 9 and 15 in section 11) returned nothing beyond the official page; no press article, no announcement on globalrecords.com. https://hackstage.ai/ , https://globalrecords.com/ . This matters for a participant because every rule will arrive through Discord or email, not through a citable document.

P7 [B] Friction in a group-branded product that a hackathon team might want to improve: one App Store reviewer of the Beach, Please! app (dated 12 Jul, year not shown) reports having to log in at every launch, a map that is not interactive, a wallet top-up that works only after tapping the pay button repeatedly, and wrong lineup and food court data even after reinstalling. https://apps.apple.com/ro/app/beach-please/id6517347898 (retrieved 2026-11-25). One reviewer only; frequency and impact unknown.

P8 [A] The same listing's version history shows releases two days apart in early July in two consecutive years. In 2025: version 1.3.0 on 07/07 added the in-app map and 1.3.1 on 09/07 updated the FAQ. In the entries without a year: 2.0.3 on 7 Jul redesigned the lineup with day filters, personal schedule and reminders, and 2.0.6 on 9 Jul corrected the lineup filter days, fixed a tab bar issue that blocked wallet buttons, rebuilt the map and added a timetable. https://apps.apple.com/ro/app/beach-please/id6517347898 . What it shows: features and fixes shipped within days of each other in early July, including one corrective release. It does not show the cause, and I did not verify the festival dates against it.

P9 [C] The event looks assembled fast (16 days from domain to build day, rules channel created 35 minutes after the server, ownership answer hidden). Hypothesis: rules, jury and criteria are still being finalised and late changes are likely. Needs: the `regulament` text and a question to hello@hackstage.ai.

P10 [C] The application payload sends two fixed values with no visible field behind them, `support` (empty) and `setup` (value `own`). Hypothesis: an earlier form draft asked whether teams need support or equipment and this was simplified to "bring your own". Visible in view-source of https://hackstage.ai/ ; the interpretation is mine.

---

## 5. Systems and tools in use

Event site (all A, view-source and headers of https://hackstage.ai/ , retrieved 2026-11-25):
- Single static HTML page (about 99 KB) behind Cloudflare, with two endpoints: `/api/config` (returns Turnstile site key, open flag, visitor country) and `/api/apply` (JSON POST).
- Cloudflare Turnstile as bot check on the last form step; a rate-limit message exists for bursts of applications.
- Meta Pixel and TikTok Pixel, loaded after consent, purpose stated as ad measurement; cookies are cleaned up after refusal.
- English and Romanian copy in one file; three colour themes defined in code under the names Noir, Nibiru and Hits, with a code comment saying only the first is active.
- `robots.txt` contains only Cloudflare's content-signals preamble as comments (24 lines) and no directives. `sitemap.xml` returns the 404 page. https://hackstage.ai/robots.txt
- Discord for team matching and, by the channel name, for rules. https://discord.gg/zGXsX7uMQu (not joined)

Group side, relevant to the job-offer promise:
- [A] Global Records careers site: no open positions on 2026-11-25; the page is titled as having no jobs and asks candidates to email a CV. It runs on WordPress (OceanWP theme) and carries a "WeGlobal" logo. No developer, data, AI or product role is advertised. https://team.globalrecords.com/
- [A] globalrecords.com links "Careers" to that site and lists no technology unit. https://globalrecords.com/
- [A] In a Forbes Romania interview published 2025-10-22, founder Lucian Stefan presented four "Human First" principles for AI in music (consent and pay for training use, protection of authentic creation, fair monetisation with a limited share for fully AI-generated works, closer fan and artist connection) and said the company is developing systems that automatically detect tracks used without licence or creator consent. No tool name, team or technology lead is given. https://www.forbes.ro/?p=471389
- [A] The Beach, Please! iOS app (App Store ID 6517347898) is published under the developer account of an individual trader with an address in Constanta, not under a group company. Features listed: lineup with day filters, personal schedule, reminders for favourite artists, map, live-now view, check-in, wallet top-up, organiser news. Rating 3.8 from 72 ratings, version 2.0.7 dated 5 Nov. https://apps.apple.com/ro/app/beach-please/id6517347898 (I deliberately do not record the individual's name; it is on the listing.)
- [B, snippet only] A search for technology leadership titles at Global Records (CTO, Head of Technology, Head of Digital, Head of Innovation) returned only marketing, sync and A&R profiles. Not a proof of absence. Query 11 below.
- [B, snippet only] One search across Romanian job boards returned no developer, data or AI advert naming Global Records. Query 10 below.

What already works well enough to set a bar: the festival app already covers lineup, schedule, reminders, map, check-in and wallet top-up (https://apps.apple.com/ro/app/beach-please/id6517347898). A prototype that only repeats those features would not be new to the organiser.

---

## 6. Collaborations with the other names on the page

From this assignment I can confirm very little; the per-organisation agents should own this.
- [A] The nine names appear together only as an unlabelled logo strip. https://hackstage.ai/
- [A] The colour themes in the site code are named Noir, Nibiru and Hits. The second matches one of the logo names. This shows the site author had that brand in mind as a design reference, nothing more. view-source of https://hackstage.ai/
- [B, snippet only] Wikipedia's article on the Nibiru resort is summarised by the search tool as naming Global Records Group the majority investor alongside Andrei Selaru (Selly). Not opened. https://en.wikipedia.org/wiki/Nibiru_(tourist_resort)
- [B, snippet only] StartupCafe pieces are summarised as listing Lucian Stefan (Global Records), George Carabelea (Big Events) and Fady Zaidan (LOFT) alongside Selly as investors in Nibiru, and Beach, Please! as started in 2022 by Selly, Global Records and George Carabelea. Not opened. https://startupcafe.ro/?p=84538 , https://startupcafe.ro/?p=89875
- [B, snippet only] Romania Insider is summarised as reporting that Believe acquired a 25% stake in Global Records (July 2024). Not opened. https://www.romania-insider.com/business/believe-global-records-stake-july-2024

---

## 7. Operational documents found

D1. Landing page and its source code, https://hackstage.ai/ (retrieved 2026-11-25). Operational content: application steps, selection and confirmation deadlines, form fields, consent wording, hidden ownership pair, payload fields (`team`, `team_size`, `name`, `email`, `link`, `phone`, `city`, `country`, `age`, `idea`, `support`, `setup`, `challenge`, `avail`, `gdpr`, `lang`, `src`, honeypot, Turnstile token).

D2. Application configuration endpoint, https://hackstage.ai/api/config (retrieved 2026-11-25): `open` true, country detected, Turnstile site key.

D3. Discord invite metadata, https://discord.com/api/v9/invites/zGXsX7uMQu?with_counts=true (retrieved 2026-11-25, not joined):
- server name `hackstage.ai`, server ID 1574892111797424159, description empty, no community features, verification level 0, no boosts
- invite lands in a text channel named `regulament`
- approximate members 57; approximate online 9 at the first read and 7 at the second read a few minutes later
- inviter is an account with the handle `hackstage.ai_96603_97432`; the invite does not expire
- the public widget is disabled (https://discord.com/api/v9/guilds/1574892111797424159/widget.json returns "Widget Disabled")

D4. Wayback Machine: no captures at all. CDX queries for `hackstage.ai`, `hackstage.ai/*`, `www.hackstage.ai/*` and `*.hackstage.ai` each returned an empty list, and the availability API returned no snapshot. https://web.archive.org/cdx/search/cdx?url=hackstage.ai&output=json&limit=60 and https://archive.org/wayback/available?url=hackstage.ai (2026-11-25). Consequence: I cannot say whether an earlier version displayed the ownership statement, nor list changes in challenges, prizes, logos or dates. With the domain only four days old this is expected.

D5. Global Records careers page, https://team.globalrecords.com/ (retrieved 2026-11-25): no vacancies; links to a privacy PDF from 2021 and a cookies PDF from 2019.

D6. App Store listing with version history and reviews, https://apps.apple.com/ro/app/beach-please/id6517347898 (retrieved 2026-11-25).

Not found: rules or regulation document, terms, privacy notice for the hackathon, jury list, judging criteria, sponsor list, press release.

---

## 8. People and voices

- Lucian Stefan, founder of Global Records (public figure). In Forbes Romania (2025-10-22) he argues the future of music is human rather than digital or analog and describes AI as a tool that should support creators; he says detection systems for unlicensed use are in development. https://www.forbes.ro/?p=471389 [A for the statements being made by the organisation]
- Jean-Baptiste Thiebaut, founder of Music Hackspace, guest column on Hypebot (2026-03-31): since AI made building fast, he says code has become cheap while taste, context and honest feedback are the scarce inputs, so music hackathons now matter mainly for bringing people together. https://www.hypebot.com/music-hackathons-in-the-ai-era-shift-toward-people-working-together/ [B]
- One anonymous App Store reviewer on the Beach, Please! app (section 4, P7). [B]
- [B, snippet only] A LinkedIn result shows a Managing Director title at Global Records for Olga Juverdeanu, and registry snippets list her as an administrator of GLOBAL RECORDS GROUP SRL. Not opened. https://www.linkedin.com/in/olga-juverdeanu-2a9a0321/
- No jury member, mentor, technology lead or hackathon spokesperson is named anywhere I could open.
- Employee reviews: undelucram.ro shows an overall rating of 2.95 from 58 reviews for Global Records, 13 salary entries and 22 interview entries, but the review texts sit behind a login, so I have no employee wording. https://www.undelucram.ro/ro/evaluari-global-records-totul-despre-mediul-de-lucru-16558 (retrieved 2026-11-25) [B]

---

## 9. Unknowns and how to find out

1. Rules text, IP and ownership terms, code-reuse rules (may a team bring pre-built code?). How: a person joins the Discord and reads `regulament`; ask hello@hackstage.ai in writing and keep the reply.
2. Jury names and judging criteria, and how finalists are picked. How: Discord announcements; direct question by email; the invitation email to selected teams.
3. Number of teams to be admitted and room capacity. How: ask; or note the ticket number received after applying (if HS numbers are sequential, it approximates the application count at that moment, which is itself an assumption to verify).
4. Which entity pays prizes and makes job offers, and whether "job offer" means employment or contract work. How: ask by email before the event; check the invitation email footer for the company name and CUI.
5. Whether the nine logo owners each bring a challenge owner, data, API access or mentors. How: Discord; ask.
6. Whether the organiser has an in-house product or engineering team. How: LinkedIn company pages (blocked for me, HTTP 403); job boards (my search budget ran out); ask in Discord.
7. Announcement date and ad creatives. How: Meta Ad Library and TikTok Creative Center searches for the page name; Instagram `hackstage.ai` viewed while logged in.
8. Whether the hidden ownership answer was ever shown. How: not recoverable from archives (none exist); ask the organiser; from now on, save the page periodically to detect changes.
9. Frequency and cost of the app issues in P7. How: count reviews by topic on App Store and Google Play around festival dates; interview attendees; ask the organiser for support-ticket counts.
10. Claims about an AI avatar promoted by Global Records. I saw this only as search snippets of opinion posts on pi.fyi, unverified and not opened; my verification search was refused for budget reasons. Treat as unverified.
11. What winners built at comparable European music hackathons (Mozart AI Hack London, Audiotool series): the pages I opened do not list winners. How: organiser social accounts or follow-up posts.

Hypotheses (all C):
- H1. The group has no visible in-house engineering function (no tech vacancies, festival app under an individual's developer account, job promise worded as continued paid building), so the hackathon doubles as a way to source builders. Test: ask who maintains current apps and who would manage the hired builders.
- H2. A jury of entertainment executives will favour demos with visible audience effect over internal tooling, even though the slogan is about how they work. Support is indirect: the organiser's brief lists audience growth first, and a comparable creative-media hackathon weighted viral and cultural potential at 25% (section "Comparable hackathons"). Test: jury list and criteria.
- H3. The ownership answer was hidden pending a decision that conflicts with "the project is yours", for example a right to continue the project with the team. Test: rules text.
- H4. Late rule changes are likely given the 16-day runway. Test: watch Discord daily until 4 December.

### Comparable hackathons (what juries reward)

No Romanian entertainment or music hackathon precedent was found. General Romanian AI hackathons appeared only as search snippets (NEXXT AI Hackathon, 28 to 29 October 2026, 8,000 EUR in prizes, https://startupcafe.ro/?p=105839 ; The Bucharest Hackathon, 25 to 26 April 2026, https://thebucharesthackathon.com/ ), not opened, winners unknown.

C1. Creative AI and Digital Media Hackathon 2026 [B]. Online, 23 to 29 April 2026, more than 1,050 participants in 356 teams, five tracks (film and video, music and audio, virtual influencers, visual art, interactive and viral experiences), over 10,000 USD in cash and credits. Stated weights: creativity and originality 30%, technical execution 25%, viral and cultural potential 25%, UX and storytelling 20%; judges looked at working prototypes rather than slides. Winners: MoodScore (cinema that adapts scenes, pacing and score to the viewer's live facial emotion), Lore (hummed or sung melody turned into a produced track), Phantom (a persistent AI influencer persona with memory that creates social content), DriftCanvas (ambient sound turned into live visuals), GhostWriter.fm (songs in imagined collaborations between artists), EchoSelf (diary turned into a podcast in the user's AI voice). All six are audience-facing generative products; none is an internal workflow tool. Source: Dataconomy, 2026-05-15, bylined "Editorial Team", organiser not named in the text, not global-press quality, not Europe-specific. https://dataconomy.com/2026/05/15/when-ai-learns-to-feel-how-a-global-hackathon-is-defining-the-future-of-creative-media/

C2. Mozart AI Hack with ElevenLabs and OpenAI [B]. London, 14 to 15 March 2026, 24 hours of building, sized for about 60 builders, solo or teams of up to 4, theme: next-generation AI music tools. Judging format: a presentation of about 3 minutes, a code review by judges, then a 10-minute finalist presentation with Q&A; judges from AI, music and venture capital. Prizes and winners are not on the page. https://luma.com/678xcfd4 (retrieved 2026-11-25)

C3. Audiotool "Let's Build!" series [B]. 11 May to 6 July 2026, online and in person, prize pool valued above 70,000 USD mostly in licences and credits from Base44, OpenAI, ElevenLabs and LANDR; participants build virtual instruments, plugins, DAW extensions, music games and education tools; one named judge leads future world design at BBC R&D. Announcement only, no winners. https://www.hypebot.com/audiotool-launches-global-lets-build-hackathon-series-for-ai-powered-music-software/ (2026-05-06)

C4. Opinion on the format [B]: see Thiebaut in section 8.

Reading across C1 to C3 (my synthesis, C): where criteria exist they reward a working prototype, technical proof under code review, and an audience story. None of the three publishes IP terms either.

---

## 10. Source list

| # | URL | Publisher | Type | Date | Opened |
|---|-----|-----------|------|------|--------|
| 1 | https://hackstage.ai/ (rendered page, source, headers) | Global Records Group (per footer) | official site | retrieved 2026-11-25 | yes |
| 2 | https://hackstage.ai/api/config | same | official site (config endpoint) | retrieved 2026-11-25 | yes |
| 3 | https://hackstage.ai/robots.txt and /sitemap.xml | same | official site | retrieved 2026-11-25 | yes |
| 4 | https://discord.com/api/v9/invites/zGXsX7uMQu?with_counts=true | Discord (organiser's server metadata) | official site | retrieved 2026-11-25 | yes |
| 5 | https://discord.com/api/v9/guilds/1574892111797424159/widget.json | Discord | official site | retrieved 2026-11-25 | yes (widget disabled) |
| 6 | https://web.archive.org/cdx/search/cdx?url=hackstage.ai&output=json&limit=60 (plus three wildcard variants) | Internet Archive | other | retrieved 2026-11-25 | yes (empty) |
| 7 | https://archive.org/wayback/available?url=hackstage.ai | Internet Archive | other | retrieved 2026-11-25 | yes (empty) |
| 8 | whois hackstage.ai (command line) | .ai registry / Cloudflare registrar | registry | retrieved 2026-11-25 | yes |
| 9 | https://www.instagram.com/hackstage.ai/ | Instagram | social post | retrieved 2026-11-25 | title only |
| 10 | https://globalrecords.com/ | Global Records | official site | retrieved 2026-11-25 | yes |
| 11 | https://team.globalrecords.com/ | Global Records | official site (careers) | retrieved 2026-11-25 | yes |
| 12 | https://www.forbes.ro/?p=471389 | Forbes Romania | interview | 2025-10-22 | yes |
| 13 | https://apps.apple.com/ro/app/beach-please/id6517347898 | Apple App Store | official listing and user reviews | retrieved 2026-11-25 | yes |
| 14 | https://www.undelucram.ro/ro/evaluari-global-records-totul-despre-mediul-de-lucru-16558 | Undelucram.ro | user review | retrieved 2026-11-25 | yes (reviews behind login) |
| 15 | https://dataconomy.com/2026/05/15/when-ai-learns-to-feel-how-a-global-hackathon-is-defining-the-future-of-creative-media/ | Dataconomy | press report | 2026-05-15 | yes |
| 16 | https://luma.com/678xcfd4 | Luma (event hosts) | official site of a third-party event | event 2026-03-14, retrieved 2026-11-25 | yes |
| 17 | https://www.hypebot.com/audiotool-launches-global-lets-build-hackathon-series-for-ai-powered-music-software/ | Hypebot | press report (announcement) | 2026-05-06 | yes |
| 18 | https://www.hypebot.com/music-hackathons-in-the-ai-era-shift-toward-people-working-together/ (read via the .md variant) | Hypebot, guest author | interview / opinion | 2026-03-31 | yes |
| 19 | https://www.hypebot.com/tag/hackathon/ | Hypebot | other (index) | retrieved 2026-11-25 | yes |
| 20 | https://termene.ro/firma/18518871-GLOBAL-RECORDS-GROUP-SRL | Termene.ro | registry aggregator | unknown | no (snippet) |
| 21 | https://targetare.ro/18518871/global-records-group-srl | Targetare.ro | registry aggregator | unknown | no (403) |
| 22 | https://www.firmeapi.ro/cui/18518871/global-records-group-srl | FirmeAPI.ro | registry aggregator | unknown | no (403) |
| 23 | https://en.wikipedia.org/wiki/Nibiru_(tourist_resort) | Wikipedia | other | unknown | no (snippet) |
| 24 | https://startupcafe.ro/?p=84538 , https://startupcafe.ro/?p=89875 , https://startupcafe.ro/?p=105839 | StartupCafe | press report | unknown | no (snippet) |
| 25 | https://www.romania-insider.com/business/believe-global-records-stake-july-2024 | Romania Insider | press report | 2024-07 | no (snippet) |
| 26 | https://www.linkedin.com/company/global-records/ | LinkedIn | official site | n/a | no (403) |
| 27 | https://www.musicbusinessworldwide.com/with-40bn-streams-75m-revenues-last-year-and-double-digit-growth-forecast-for-2026-romanias-global-records-is-redefining-indie-success-in-central-and-eastern-europe | Music Business Worldwide | press report | unknown | no (403) |
| 28 | https://www.tiktok.com/@globalrecords | TikTok | social post | n/a | no (title only, no content) |
| 29 | https://vibehack.eu/cities/bucharest | VibeHack | official site of a third-party event | n/a | no content returned |
| 30 | https://www.hypebot.com/?p=92000 | Hypebot | press report | unknown | no (redirected to home page) |
| 31 | https://lbbonline.com/news/Winners-Revealed-for-Inaugural-AI-and-Tech-Sandbox-Global-Hackathon | LBB | press report | unknown | no (403) |
| 32 | pi.fyi opinion posts about Global Records and AI | pi.fyi | social post / opinion | unknown | no (snippet) |

---

## 11. Queries run

Web searches performed (16):
1. HACKSTAGE hackathon Global Records vibe coding București decembrie 2026
2. "hackstage" "Global Records" hackathon
3. hackstage.ai hackathon "Entertainment 2.0" Global Records Group
4. Global Records hackathon "vibe coding" 15.000 euro premii București 7 decembrie
5. "hackstage" hackathon București "Global Records" OR "Selly" OR "Beach, Please" OR "NIBIRU"
6. "hackstage.ai"
7. "Global Records" hackathon inteligență artificială programatori 2026
8. hackstage hackathon linkedin "Global Records" "24H" "vibe coding" entertainment Bucharest post
9. instagram.com hackstage.ai OR "hackstage" hackathon "7 decembrie" București vibe coding entertainment
10. "Global Records" angajări developer OR programator OR "data analyst" OR "AI" job București
11. "Global Records" "Head of Technology" OR "CTO" OR "Chief Technology" OR "Head of Digital" OR "Head of Innovation" Romania
12. "Global Records Group" Selly "Beach, Please!" NIBIRU grup structură Stefan Lucian acționari
13. Global Records inteligență artificială AI artist OR videoclip OR controversă OR platformă OR aplicație
14. Beach Please aplicație festival app cashless tehnologie dezvoltatori Selly "aplicația"
15. Selly hackathon "vibe coding" OR "hackathon" 2026 Global Records "entertainment" programatori premii 15.000
16. "Global Records Group" 2026

Result for the hackathon itself: queries 1 to 9 and 15 returned the official page and nothing else about HACKSTAGE.

Searches refused because the shared search budget of the run was exhausted (3):
17. music or entertainment hackathon Europe 2025 2026 winners (Measure of Music, Music Tech Europe, Sónar, Wallifornia, Reeperbahn)
18. ejobs OR bestjobs OR hipo "Global Records" loc de muncă 2026 developer OR software OR IT OR AI
19. Global Records "Lolita" avatar AI artist România lansare 2026

Direct lookups: Discord invite API (twice), Discord widget API, Wayback CDX API (four URL patterns) and availability API, whois, live page source and headers, `/api/config`, `robots.txt`, `sitemap.xml`.

Pages with text aimed at automated readers: `robots.txt` on hackstage.ai carries Cloudflare's standard content-signals notice addressed to crawlers; it sets no signal and I did not act on it. No other page contained instructions addressed to an AI.
