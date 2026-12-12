# 24. Industry research: Challenge 5, Content & Production

Run date: 2026-11-25. Scope: the industry side of Challenge 5 at HACKSTAGE (Bucharest, 7 December 2026): music release operations, the video and film pipeline, creator content. Purpose: give the analyst material to DISPROVE product ideas.

Conventions: every factual statement carries the URL it came from. "Opened: yes" means the page was fetched and read in this run. "Opened: no" means only a search-result summary or an unreadable page was seen, and the statement must not be relied on.

## 0. Limits of this run (read first)

1. The web search budget shared by the whole research run (200 searches) ran out after my sixth query. Four further queries were refused. I did not work around the limit. Everything after that came from direct fetches of first-party pages whose address I already had or found by following links on the site.
2. Consequence: no trade-press interviews (Variety, Deadline, Screen Daily, Music Ally, Music Business Worldwide) were opened, no Romanian-language vendor search was possible, and two pains named in the brief (approvals scattered across messaging apps, clip production at volume) have no independent evidence here.
3. Netflix partner documentation could not be read (details in Dead ends). Amazon Prime Video's public partner documentation was read instead.
4. Pages were read through a fetch tool that summarises the page. Figures below should be rechecked on the page before they are quoted in a pitch.
5. No opened page contained instructions addressed to an AI or to the reader.
6. Tool calls used: about 59, against a budget of 30 to 45 (redirect chains, four refused searches, vendor pages that needed a second fetch).

## A. Pains (12 documented, then what could not be documented)

### A1. Music deliveries are flagged or held for metadata, artwork and audio defects
- Who and when: label and distributor release operations, between upload and release date.
- Today: the distributor runs automated checks plus a manual review, the label fixes and resubmits. LabelGrid describes validation at save plus manual review before release on its pricing page: <https://labelgrid.com/pricing/> (opened: yes).
- What the source shows: LabelGrid's own review-queue data: artist identity problems on about 1 in 18 releases, genre mismatches about 1 in 28, missing payment or tax details about 1 in 5, off-spec artwork about 1 in 55 covers, digital clipping flagged on about 1 in 5 releases. Items that actually hold a release: detected silence, undersized artwork, a release date in the past, identifier or core metadata mismatches. The post cites Spotify guidance of roughly five business days to make a release live. <https://labelgrid.com/blog/content-distribution/why-music-releases-get-delayed/> (2026-06-18, updated 2026-07-09; opened: yes).
- Source type: commercial_claim. Vendor data, no sample size, no method. The five-business-day figure was NOT confirmed on a Spotify page.
- Supporting, from the standards body: DDEX keeps best-practice pages on invalid messages and malformed identifiers and runs a free validator, which shows the problem class is recognised: <https://kb.ddex.net/implementing-each-standard/electronic-release-notification-message-suite-(ern)> (opened: yes).
- Local relevance: plausible for any label delivering to streaming services. Unknown whether the group operates its own delivery feed or uses a third-party distributor, which decides who sees these errors.

### A2. Publishing royalties stay unmatched or unclaimed
- Who and when: publishers, songwriters and their administrators, after release.
- Today: members search and repair data with The MLC's Public Search, Member Hub catalogue export, Matching Tool and Claiming Tool. <https://pages.themlc.com/2025-annual-royalty-recap> (opened: yes).
- What the source shows: in 2025 The MLC distributed $775.5 million; the match rate averaged 90% for 2025 distributions (85% initially, before reprocessing). As of the February 2026 distribution: blanket unmatched about $328.2 million (7.8% of royalty pools processed), unclaimed about $260.5 million (6.2%), held about $26.2 million (0.6%), total pending about $614.9 million. Same URL.
- Source type: official_document (the US statutory mechanical licensing collective reporting on itself). Page undated; data cut-off February 2026.
- Not opened: a Music Business Worldwide headline says market-share distribution of unmatched and unclaimed royalties begins in April 2027 (HTTP 403 on fetch): <https://www.musicbusinessworldwide.com/the-mlc-has-paid-out-more-than-4-2bn-to-songwriters-and-publishers-to-date-and-will-begin-market-share-distributions-of-unmatched-and-unclaimed-royalties-in-april-2027/>. A different figure of $424.4 million appears in a Music Ally headline reposted by The MLC (not opened): <https://blog.themlc.com/press-releases-beta/music-ally-mlc-reveals-4244m-unmatched-us-streaming-royalties>. The two figures come from different dates and must not be compared.
- Local relevance: US mechanical royalties only. Applies to the group's publishing catalogue to the extent it is streamed in the US. Size of exposure unknown.

### A3. Changing deal terms or dates after delivery takes a release offline unless every active deal is resent
- Who and when: whoever operates the DDEX feed (label or distributor), after first delivery, when a price, an offer or a date changes.
- Today: resend the complete release message with all active deals.
- What the source shows: DDEX explains that a release message is treated by the service as the complete picture of the deals. If the sender transmits only the new or changed deal, the service removes the release until that deal's start date. Worked examples are given for adding a streaming offer and for a price cut. <https://kb.ddex.net/implementing-each-standard/best-practices-for-all-ddex-standards/deals-and-commercial-aspects/avoiding-dropouts-(or%3A-how-to-signal-deal-changes)> (opened: yes, undated).
- Also: the release date and original release date fields never decide whether a release may go live; only the start and end dates in the deal section do. Four older date fields are deprecated. <https://kb.ddex.net/implementing-each-standard/best-practices-for-all-ddex-standards/guidance-on-releaseresourcework-metadata/original-release-date%2C-release-date-and-other-dates> (opened: yes, undated).
- Source type: regulator_or_standard.
- NOT found: any source listing everything else that must be redone when a release date moves (pitching, pre-save pages, advertising, video premiere, clips). The search for it was refused.
- Local relevance: direct only if a group company runs its own DDEX feed; otherwise the distributor absorbs it. Unknown.

### A4. Release data scattered across spreadsheets, email and folders (music)
- Who and when: small label teams, from signing to release and again when royalty statements arrive.
- Today: a spreadsheet as system of record, metadata updates by email, files renamed FINAL, manual reconciliation of a replacement master that arrives after metadata was finalised, royalty statements matched back by hand months later.
- What the source shows: a first-person account by Adam Fitzgerald, founder of an independent label and of the release management product Blackbox RMS. Concrete examples, no survey data. The article does not mention messaging apps. <https://www.hypebot.com/why-are-we-still-managing-modern-releases-like-its-2005/> (2026-07-30; opened: yes).
- Source type: commercial_claim (the author sells the remedy; he is also a practitioner).
- Local relevance: unknown. The account is about one- or two-person labels; a larger group may already use a distributor's system or an in-house one.

### A5. Cue sheets arrive in inconsistent formats and are often incomplete
- Who and when: producers, broadcasters, publishers and collecting societies, at delivery and after broadcast.
- Today: one document per production, in society-specific or client-specific templates, re-keyed by each recipient.
- What the source shows: CISAC launched AVR+ on 18 June 2026: a public, machine-readable JSON schema based on the Global Cue Sheet Standard 2.0, which also carries recording metadata. CISAC describes existing cue sheets as scattered, inconsistently formatted and frequently incomplete. No figures. Schema at formats.cisac.org/avr/. <https://www.cisac.org/Newsroom/news-releases/cisac-launches-first-global-format-modernise-audiovisual-music-data-and> (2026-06-18; opened: yes).
- Source type: regulator_or_standard.
- Local relevance: relevant to any Romanian producer reporting music. Whether UCMR-ADA accepts AVR+ was not found: unknown.

### A6. A streamer makes the producer deliver the cue sheet and clear all music itself
- Who and when: licensor or production company, at delivery of a licensed title.
- Today: fill the streamer's template, name the file by its convention (film title or series, season and episode, then a fixed suffix and the date), upload to a secured folder.
- What the source shows: Prime Video states cue sheets are a mandatory deliverable for licensed titles where it holds a first-run or exclusive licence in one or more territories; the content provider creates them; all music must be fully cleared; Prime Video has no blanket synchronisation agreements for commercial or production library music, but does have agreements with collecting societies for broadcast rights. No deadline and no consequence for a missing cue sheet are stated. <https://videocentral.amazon.com/support/pt_BR/music-rights-requirements> (2026-03-30; opened: yes).
- Source type: official_document (streamer partner documentation).
- Local relevance: applies if a group company licenses a film or series to Prime Video. Whether it does is unknown.

### A7. Romanian TV stations file a quarterly electronic playlist of every musical work broadcast
- Who and when: television broadcasters, after broadcast, by the 25th of the first month after each quarter.
- Today: an electronic report with a cover letter, plus a signed and stamped quarterly revenue report (subscriptions, advertising, budget allocations, other broadcasting income).
- What the source shows: UCMR-ADA asks for the list of works broadcast daily with: work title, author (composer, lyricist, arranger), duration and number of daily broadcasts, date, time and programme name. Legal basis: ORDA Decision 170/2007, partly amended by Decision 41/2008. The page does not state the file format or penalties. <https://ucmr-ada.ro/utilizatori/televiziune/> (undated, footer 2025; opened: yes).
- Source type: regulator_or_standard (collecting society applying an ORDA methodology).
- Local relevance: direct for any group entity holding a TV licence. For a company that produces shows for a broadcaster, the broadcaster needs this data per programme, so the producer is the practical source of it (my inference, not stated on the page).

### A8. Romanian cinemas report cue sheets for each film screened, every quarter
- Who and when: cinemas, after theatrical release, by the 20th of the month after each quarter. The data sits with the film's producer or distributor.
- Today: a written and electronic report with the list of films screened, monthly revenue per film, the cue sheets for each film, and a signed and stamped cover letter with total quarterly revenue.
- What the source shows: remuneration of 1.6% of ticket and subscription revenue plus VAT, with a minimum of 200 lei per film. Methodology published by ORDA Decision 87/2013 (Official Gazette 468 of 29.07.2013), updated under Law 69/2022 and Law 8/1996. The page does not list the fields required in the cue sheet. <https://ucmr-ada.ro/utilizatori/cinematografe/> (undated, footer 2025; opened: yes).
- Source type: regulator_or_standard.
- Local relevance: high if the group releases films in Romanian cinemas: each cinema needs the film's cue sheet. The page does not name producers or distributors as the obligated party.

### A9. Online streaming services in Romania report music use on a manual table with no identifiers
- Who and when: operators of websites or apps that stream music, monthly (the template asks for month and year), after use.
- Today: the UCMR-ADA table. Header: user, address, URL, reporting period. Columns: work title; authors; performer; duration of use per work in seconds; number of plays; total duration in seconds. Signed by the user's representative. There is no ISRC or ISWC column. <http://ucmr-ada.ro/fisiere/playlist_streaming.pdf> (file metadata 2011-11-16, made with Excel 2007; opened: yes, read from the downloaded copy).
- What the source shows: five licence variants exist (paid streaming, free streaming, streaming as background music, paid download, free download); there are separate report templates for download, streaming and the calculation base; some sub-publisher catalogues are excluded from Internet use by notice (examples on the page: Round Hill catalogues via Schubert Music Publishing from 07.05.2017; the AC/DC repertoire via Universal Music Publishing Romania). The updated methodology file was uploaded in April 2022. <https://ucmr-ada.ro/utilizatori/internet-tonuri-de-apel-si-tonuri-in-asteptare/> (undated; opened: yes).
- Source type: regulator_or_standard.
- Local relevance: applies to group-owned sites or apps that stream music themselves. Not verified for content published on YouTube or TikTok, where the platform's own licences may apply: unknown.

### A10. Streamer deliverables are split across many separate specifications that change on different dates
- Who and when: producer, distributor or post-production supervisor, at delivery.
- Today: a hand-built delivery checklist per title; bulk delivery over Amazon S3 or IBM Aspera.
- What the source shows: Prime Video's delivery hub lists separate guides for artwork (with its own quality and compliance guide and templates), audio, timed text, video, title metadata (MovieLabs MEC XML), playable assets, rights and avails (EMA Avail), dub cards, APIs and pre-orders, for two partner types (managed contract and self-publishing). The guides carry dates from 2024-09-30 to 2026-10-28. <https://videocentral.amazon.com/support/delivery-specifications> and <https://videocentral.amazon.com/support> (opened: yes; the hub is an index, the individual guides were not opened).
- Source type: official_document.
- Local relevance: applies when delivering directly to a streamer. Whether the group delivers directly or through an aggregator is unknown.

### A11. Production tools do not share a data model
- Who and when: studios, vendors and software suppliers across production and post-production.
- Today: custom engineering per integration and manual handoffs between applications.
- What the source shows: MovieLabs published its 2030 Vision in 2019 on behalf of its member studios. Its programmes aim to replace repetitive tasks, to cut custom engineering and integration effort (Interoperable Workflows) and to define a shared schema so applications can exchange data (Ontology for Media Creation). Its industry forum has more than 60 member companies. The page does not list the ten principles and does not describe scattered versions or approvals as such. <https://movielabs.com/production-technology/the-2030-vision/> (opened: yes).
- Source type: regulator_or_standard (industry body).
- Local relevance: indirect. Written for Hollywood-scale studios; a mid-size Romanian producer feels it as copying data between tools. Intensity unknown.
- Note for the analyst: Yamdu states that its API is based on this ontology (<https://yamdu.com/en/>), so the standard is already being adopted by an incumbent.

### A12. Every sponsored video must be declared as paid promotion, and legal compliance stays with the creator
- Who and when: creators and their networks, at upload of each video containing product placement, sponsorship or endorsement.
- Today: tick the paid promotion setting in YouTube Studio (desktop or mobile). Brand and talent approvals happen outside the platform.
- What the source shows: YouTube requires the declaration, adds a disclosure label at the start of the video, and says creators and their partners are responsible for legal requirements. It points to local regulators in the US, UK, France, Germany and Korea; Romania is not named. The page does not state a penalty for non-declaration in general. <https://support.google.com/youtube/answer/154235?hl=en> (opened: yes).
- Source type: official_document (platform policy).
- Local relevance: direct for a creator network publishing on YouTube. Romanian broadcast rules on product placement (audiovisual law, CNA code, AVMSD Article 11) were NOT verified in this run.

### Additional local obligations seen but not counted above
- Phonogram and videogram producers must register with UCMR-ADA (activity code 1820, certificate from the ORDA national register), obtain a non-exclusive licence authorisation for each album, and file quarterly spreadsheets of items reproduced and distributed. There are separate application forms for videograms that are films and for other videograms. <https://ucmr-ada.ro/utilizatori/fonograme-videograme/> (opened: yes). Relevance to streaming-only releases: unknown.
- The CNC home page announces revised monthly and quarterly declaration forms for payment obligations, applying from the September 2026 reporting period (announcement dated 29.09.2026), a settlement guide for non-reimbursable support, and funding applications through its SDFC platform. <https://cnc.gov.ro> (opened: yes, home page only; the film classification procedure at <https://cnc.gov.ro/?page_id=52424> was not opened).
- UCMR-ADA has an online client platform, described on its home page as being for ambient music and for concert organisers: <https://ucmr-ada.ro> (opened: yes). No online channel for audiovisual producers was visible on the pages read.

### Pains named in the brief that I could NOT document
- Versions and approvals scattered across messaging apps and drives (video): no independent source opened. Only A4 (vendor-authored, music) and A11 (indirect) touch it.
- Clip production at volume: no independent source opened. Only vendor pricing pages (section B).
- Subtitles and localisation rework: Netflix specifications unreadable; Prime Video's timed text and dub card guides exist but were not opened.
- Product placement obligations in film and TV: not verified (EUR-Lex returned an empty page; the Romanian search was refused).
- Netflix, from search summaries only (opened: no): its branded sound mix specification asks for stems labelled dialogue, music, effects or narration; IMF is its final delivery format; a QC error code glossary and a localisation, accessibility and dubbing specification (version 5.1) exist. Addresses seen: <https://backlothelp.netflix.com/hc/en-us/articles/360001794307-Netflix-Sound-Mix-Specifications-Best-Practices-v1-5>, <https://backlothelp.netflix.com/hc/en-us/articles/360050414074-Netflix-Branded-Content-QC-Error-Code-Glossary>, <https://backlothelp.netflix.com/hc/en-us/articles/7357416307603-Localization-Accessibility-and-Dubbing-Branded-Delivery-Specifications>.

## B. Incumbent tools (pages opened 2026-11-25 unless marked)

### Video and film
1. **Frame.io (Adobe)**. <https://frame.io/pricing> (opened: yes)
   - Covers: video review and approval with shares, comments, version stacks, comparison viewer, custom metadata, collections, workflow status; Camera to Cloud and transcription and captions even on the free plan; branded and passphrase-protected shares, link expiry and one watermark template on Pro; restricted projects and internal comments on Team; single sign-on, access groups, asset lifecycle management on Enterprise; forensic watermarking and DRM only in the top enterprise tier.
   - Not on the page: scheduling, script breakdown, rights or music clearance, cue sheets, delivery to distributors.
   - Price: Free (2 members, 2 GB, 2 projects); Pro $15 per member per month (up to 5 members); Team $25 per member per month (up to 15); Enterprise custom. Annual billing saves 13%.
   - Named users: none read on this page. Romania or CEE: nothing on this page.
2. **Yamdu**. <https://yamdu.com/en/> and <https://yamdu.com/en/pricing/> (opened: yes)
   - Covers: production management for film, TV, commercials, documentary and unscripted: script breakdown with AI suggestions that departments confirm, stripboard and day-out-of-days, call sheets, cast and crew, calendars, budgeting, time cards with payroll export, CO2 and green-production budgeting, file sharing with comments. API based on the MovieLabs ontology; an API and MCP server page is linked.
   - Not seen: modules for deliverables, music or cue sheets, rights clearances, product placement, or an approval workflow. Post-production is mentioned only in passing.
   - Price: the pricing page shows no public prices.
   - Named users: Constantin Film (case study on a Netflix series), Farpoint Films, University of Melbourne; customer logos include Netflix, NBCUniversal, ORF, ServusTV, ProSiebenSat.1, SRF.
   - Romania or CEE: Polish and Hungarian language versions; no Romanian; a Creative Europe logo is shown.
3. **Filmustage**. <https://filmustage.com/pricing/> (opened: yes)
   - Covers: AI script breakdown, scheduling with conflicts and day-out-of-days, budgeting, scene and full-script synopsis, scene analysis, VFX breakdown, call sheets; says it imports scripts in any language and format; SOC 2 Type II and Trusted Partner Network.
   - Not on the page: post-production review, deliverables, cue sheets, product placement or clearance detection.
   - Price: Free (AI breakdown of 20% of scenes, 1 active project); Director's Cut from $49 per month or $408 per year; Enterprise custom; academic pricing on request.
   - Named users: none; claims 45,000+ filmmakers. Romania or CEE: nothing; Romanian not named.
4. **StudioBinder**. <https://app.studiobinder.com/pricing/> (opened: no; the page is rendered by script and only its title was readable: film and TV production management software and call sheet templates). Features and prices NOT verified in this run.

### Music release operations
5. **Reprtoir**. <https://www.reprtoir.com/pricing> (opened: yes)
   - Covers: catalogue management, release builder with release packages for distributors such as Believe and The Orchard, metadata enrichment, audio AI tagging (paid add-on), secured B2B playlists, contract management, royalty accounting, CWR export.
   - Not on the page: DDEX delivery to streaming services, approval workflows, release scheduling. Video appears only as an asset type. No cue sheets.
   - Price: Free; Starter $49, Professional $129, Business $299, Enterprise $999 per month; extra user $49. Based in France.
   - Named users: none (EY, HSBC and Bpifrance are listed as advisers or backers). Romania or CEE: nothing.
6. **LabelGrid**. <https://labelgrid.com/pricing/> (opened: yes)
   - Covers: distribution to streaming services with DDEX ERN 3.8 and 4.3 feeds, automated validation at save plus manual review before release, release scheduling, pre-saves and landing pages, royalty splits, statements and recoupment tracking, label portals, REST API with sandbox, an official MCP server, white-label options; a pre-flight QC add-on is in beta.
   - Not on the page: artist or talent approval workflow, video production, cue sheets.
   - Price: Solo $99, Basic $199, Pro $499 per year; custom distribution from $999 per year; API plans from $1,668 per year on a two-year commitment.
   - Named users: none; states Merlin membership and Spotify preferred provider status. Romania or CEE: nothing; company in Denver, USA; EU and US hosting.
7. **DDEX validator (free, from the standards body)**. Described at <https://kb.ddex.net/implementing-each-standard/electronic-release-notification-message-suite-(ern)> (opened: yes; the validator itself at ddex-validator.ddex.net was not opened)
   - Covers: checks an uploaded release message against the ERN XML schema and returns errors; does not retain uploaded data. Latest ERN version: 4.3.2. Spotify accepts ERN 3.8 and above and encourages ERN 4: <https://providersupport.spotify.com/article/questions-on-ddex> (opened: yes).
   - Not covered: only schema conformance is described. Checks against each service's own rules are not mentioned (my reading: out of scope).
   - Price: free; a DDEX implementation licence is required before going live.

### Rights, cue sheets, licensing
8. **Soundmouse**. <https://www.soundmouse.com/> (opened: yes)
   - Covers: cue sheet platform: music recognition analyses video and audio and builds cue sheets automatically, end-to-end workflow, review and approval inside the platform, compliance with 60+ collecting societies.
   - Not on the page: which societies (so UCMR-ADA support is unknown), pricing, anything on release operations or video review.
   - Price: not public. Named users: BBC, UKTV, RTL, RTL ZWEI, sport1, lumo tv, FanDuel Sports Network, PBS, APM Music, Warner Chappell Music.
   - Romania or CEE: offices in London and Colombo; nothing on Romania or CEE.
9. **Orfium**. <https://www.orfium.com/> (opened: yes)
   - Covers (home page): for rights holders, catalogue management of user-generated content on YouTube, TikTok and Meta, and SyncTracker, a licence-tracking platform (subscriptions and single licences, start and end dates, usage limits, channel licences) with API and web interface.
   - Not on the page: cue sheets, broadcasters, Soundmouse. Aimed at publishers, labels, production music companies and societies, not at creators checking a clip before posting.
   - Price: not public. Named users (logos): Warner Music Group, Sony Music Publishing, Warner Chappell, Kobalt, MCPS, Audio Network and others. Romania or CEE: nothing.
10. **Cuetrak (Music Reports, Inc.)**. <https://www.cuetrak.com/> (opened: yes, but only a login page and terms were readable)
    - Verified: a business-to-business service operated by Music Reports from California. Product features, prices and customers could NOT be verified.

### Creator content
11. **OpusClip**. <https://www.opus.pro/pricing> (opened: yes)
    - Covers: AI clipping of long video (by spoken words; by visuals, sound and emotion on higher plans), virality score, captions, reframing with object tracking, B-roll, brand templates, team workspace, scheduler to YouTube Shorts, TikTok and Instagram (more networks on Pro), bulk export, video editing and scheduler APIs, an MCP connector.
    - Not on the page: an approval workflow (member permissions are marked as coming soon), licensing terms for added music, any copyright check. Transcription is described as multi-language without a list; Romanian is not named.
    - Price: Free; Starter $15 per month; Pro $29 per month; Business custom.
    - Named users: none as customers; features creators and media such as Univision and Valuetainment.
12. **Descript**. <https://www.descript.com/pricing> (opened: yes)
    - Covers: editing video by editing text, transcription, clip creation, captions, translation and audio dubbing, commenting and live collaboration, share pages.
    - Not on the page: an approval workflow for brands or talent, music rights clearance (only a royalty-free stock library).
    - Price: Free; Hobbyist $16 or $24, Creator $24 or $35, Business $50 or $65 per person per month (the lower figure appears to be annual billing); Enterprise custom.
    - Named users: says it is trusted by teams at BBC, Netflix, Spotify and Siemens.
    - Romania: Romanian is listed for transcription (25 languages), caption translation (61) and audio dubbing (30).

### Platform-native and generic
13. **YouTube Studio paid promotion setting**. <https://support.google.com/youtube/answer/154235?hl=en> (opened: yes). Per-video declaration that adds a disclosure label. Free. No approvals, no contract or deliverable tracking, no cross-platform view.
14. **Generic stack** (spreadsheet, Airtable or Notion, shared drive, messaging group). Not opened; reasoned, not vendor-verified. See section C.

Named in sources but not opened: Blackbox RMS (release management, mentioned in the Hypebot piece). Listed in the brief but not opened for lack of budget: Air, Iconik, ftrack, Autodesk Flow Production Tracking, Dramatify, Largo.ai, DISCO, Songspace, Labelcamp, FUGA, AudioSalad, Revelator (its /pricing address returned 404), Session Studio, TuneSat, Rightsline, Vizard, Munch, CapCut.

Romanian or regional providers: none found. This is weak evidence, because the Romanian-language searches could not be run.

## C. The uncomfortable question: is a configured generic tool enough?

Mostly yes for tracking, no for checking and converting.

Yes, a spreadsheet, Airtable or Notion base plus a shared drive covers:
- The release calendar and checklist: one record per release with owner, status, dates, links to masters and artwork. This is exactly what the vendor-authored account in A4 says small labels already do; its complaint is discipline, not missing features.
- A deliverables tracker per streamer: one row per asset with a link to the relevant guide (A10 shows the guides are public and separately dated).
- Cue sheets as tables. UCMR-ADA's own streaming template is a six-column sheet made in Excel (A9), and Prime Video supplies its own template (A6).
- The paid promotion flag: on YouTube it is a tick box at upload (A12); a column in a content calendar tracks it.
- Review and approval of video, if the team adds Frame.io at $15 to $25 per member per month, and clip production with OpusClip at $15 to $29 per month or Descript, which lists Romanian (section B).

No, a generic tool does not:
- Validate a delivery against the DDEX schema or a service's rules. But this is already sold or free: the DDEX validator, and distributors such as LabelGrid that validate at save and review by hand. It is an incumbent, not a gap.
- Recognise the music in a finished mix and build the cue sheet. Soundmouse sells this to broadcasters; no public price, so a small producer may be priced out (unverified).
- Convert one cue sheet into several target layouts (UCMR-ADA TV playlist fields in A7, the streaming table in A9, a streamer template in A6, CISAC AVR+ JSON in A5). I found no product page that claims the Romanian layouts.
- Know what must be redone when a date or a master changes. DDEX shows one hard consequence (A3: resend every active deal or the release drops out). A spreadsheet has no dependency logic. I found no independent evidence of how often this bites.

Why: generic tools store status. They do not hold the rule sets (schemas, society layouts, streamer specifications) and they cannot inspect media. The specialised incumbents that do are priced for broadcasters and distributors, so what remains is a size and locality gap, not a functional one.

## D. KPIs practitioners use

Sourced:
- Match rate: share of reported usage matched to registered works. The MLC reports a 90% average for 2025 distributions. <https://pages.themlc.com/2025-annual-royalty-recap>
- Unmatched and unclaimed royalties, as value and as a share of the pool: 7.8% unmatched and 6.2% unclaimed as of February 2026. Same URL.
- Delivery flag and hold rate per release, by cause (identity, genre, artwork, audio). LabelGrid publishes such ratios from its own queue (vendor data). <https://labelgrid.com/blog/content-distribution/why-music-releases-get-delayed/>
- Lead time: days between delivery and release date, and share of releases delivered inside the service's window. LabelGrid cites Spotify guidance of about five business days (not confirmed on a Spotify page). Same URL.
- Dropouts: releases unintentionally taken down after a deal or date update. <https://kb.ddex.net/implementing-each-standard/best-practices-for-all-ddex-standards/deals-and-commercial-aspects/avoiding-dropouts-(or%3A-how-to-signal-deal-changes)>
- Cue sheet timeliness: share filed by the deadline. UCMR-ADA: the 25th of the month after the quarter for TV, the 20th for cinemas. <https://ucmr-ada.ro/utilizatori/televiziune/>, <https://ucmr-ada.ro/utilizatori/cinematografe/>
- Cue sheet completeness: share of cues carrying title, authors, duration and usage data, the fields UCMR-ADA asks for and that CISAC says are often missing. <https://www.cisac.org/Newsroom/news-releases/cisac-launches-first-global-format-modernise-audiovisual-music-data-and>
- Disclosure compliance: share of sponsored videos with the paid promotion flag set. <https://support.google.com/youtube/answer/154235?hl=en>

Inferred (no opened source states them as KPIs):
- Deliverables accepted first time versus redelivered, per asset type.
- Review cycle: versions per asset and time from upload to approval.
- Clip throughput and cost: clips per source hour, cost per clip, time to publish. Clip tools price by plan and credits, which is vendor framing.

## E. Open gaps (hypotheses; absence of results is weak evidence, and here searches were cut short)

1. Hypothesis: no tool seen outputs UCMR-ADA's own report layouts (TV quarterly playlist, cinema cue sheets, streaming table) from one production cue sheet. Soundmouse claims 60+ societies but names none. UCMR-ADA's client platform is described as covering ambient music and concerts only.
2. Hypothesis: no tool seen links a music release to its videos, clips, cue sheets and deliverables, so nothing computes what must be redone when a date or a master changes. The music tools and the video tools opened do not mention each other's domain.
3. Hypothesis: support for CISAC AVR+ JSON is scarce because the format was published in June 2026. Vendor support was not checked.
4. Hypothesis: clip tools lack talent and brand approval plus a music-rights check before posting. OpusClip marks member permissions as coming soon; Descript offers comments only; Frame.io covers approval but not clipping; Orfium serves rights holders, not creators.
5. Hypothesis: no production management tool is offered in Romanian. Yamdu has Polish and Hungarian but no Romanian. No Romanian vendor was found, but local searches could not be run.
6. Hypothesis: nobody tracks streamer specification changes for small producers. Prime Video guides carry dates up to 2026-10-28. I did not search for a watcher product.

## F. Novelty checks for the analyst (ideas that are already products)

- AI script breakdown, scheduling, budgeting: Filmustage (free tier, from $49 per month), Yamdu.
- Video review and approval with versions: Frame.io ($15 to $25 per member per month).
- Release metadata validation before delivery: DDEX validator (free), LabelGrid (validation at save plus manual review, pre-flight QC add-on in beta).
- One place for a label's catalogue, releases, contracts and royalties: Reprtoir (from free), Blackbox RMS (not opened).
- Automatic cue sheets by music recognition, with review and approval: Soundmouse.
- Licence tracking for music in user-generated content: Orfium SyncTracker.
- AI clipping with captions, reframing and scheduling: OpusClip ($15 to $29 per month), Descript (Romanian listed).
- An agent or MCP interface to these tools: Yamdu, LabelGrid and OpusClip each advertise an MCP server or connector, so a chat agent on top of production data is not new either.

## Sources

| # | URL | Publisher | Type | Date | Opened |
|---|-----|-----------|------|------|--------|
| 1 | https://kb.ddex.net/implementing-each-standard/electronic-release-notification-message-suite-(ern) | DDEX | regulator_or_standard | retrieved 2026-11-25 | yes |
| 2 | https://kb.ddex.net/implementing-each-standard/best-practices-for-all-ddex-standards/guidance-on-releaseresourcework-metadata/original-release-date%2C-release-date-and-other-dates | DDEX | regulator_or_standard | retrieved 2026-11-25 | yes |
| 3 | https://kb.ddex.net/implementing-each-standard/best-practices-for-all-ddex-standards/deals-and-commercial-aspects/avoiding-dropouts-(or%3A-how-to-signal-deal-changes) | DDEX | regulator_or_standard | retrieved 2026-11-25 | yes |
| 4 | https://providersupport.spotify.com/article/questions-on-ddex | Spotify | official_document | retrieved 2026-11-25 | yes |
| 5 | https://labelgrid.com/blog/content-distribution/why-music-releases-get-delayed/ | LabelGrid | commercial_claim | 2026-06-18 | yes |
| 6 | https://www.hypebot.com/why-are-we-still-managing-modern-releases-like-its-2005/ | Hypebot (guest author, Blackbox RMS) | commercial_claim | 2026-07-30 | yes |
| 7 | https://pages.themlc.com/2025-annual-royalty-recap | The MLC | official_document | unknown (data to 2026-02) | yes |
| 8 | https://www.cisac.org/Newsroom/news-releases/cisac-launches-first-global-format-modernise-audiovisual-music-data-and | CISAC | regulator_or_standard | 2026-06-18 | yes |
| 9 | https://videocentral.amazon.com/support/pt_BR/music-rights-requirements | Amazon Prime Video | official_document | 2026-03-30 | yes |
| 10 | https://videocentral.amazon.com/support | Amazon Prime Video | official_document | retrieved 2026-11-25 | yes |
| 11 | https://videocentral.amazon.com/support/delivery-specifications | Amazon Prime Video | official_document | retrieved 2026-11-25 | yes (index only) |
| 12 | https://support.google.com/youtube/answer/154235?hl=en | YouTube Help | official_document | retrieved 2026-11-25 | yes |
| 13 | https://ucmr-ada.ro | UCMR-ADA | regulator_or_standard | unknown | yes |
| 14 | https://ucmr-ada.ro/utilizatori/televiziune/ | UCMR-ADA | regulator_or_standard | unknown | yes |
| 15 | https://ucmr-ada.ro/utilizatori/internet-tonuri-de-apel-si-tonuri-in-asteptare/ | UCMR-ADA | regulator_or_standard | unknown | yes |
| 16 | http://ucmr-ada.ro/fisiere/playlist_streaming.pdf | UCMR-ADA | regulator_or_standard | 2011-11-16 (file metadata) | yes |
| 17 | https://ucmr-ada.ro/utilizatori/fonograme-videograme/ | UCMR-ADA | regulator_or_standard | unknown | yes |
| 18 | https://ucmr-ada.ro/utilizatori/cinematografe/ | UCMR-ADA | regulator_or_standard | unknown | yes |
| 19 | https://cnc.gov.ro | Centrul National al Cinematografiei | official_document | retrieved 2026-11-25 | yes (home page only) |
| 20 | https://movielabs.com/production-technology/the-2030-vision/ | MovieLabs | regulator_or_standard | retrieved 2026-11-25 (paper from 2019) | yes |
| 21 | https://frame.io/pricing | Frame.io (Adobe) | commercial_claim | retrieved 2026-11-25 | yes |
| 22 | https://yamdu.com/en/ and https://yamdu.com/en/pricing/ | Yamdu | commercial_claim | retrieved 2026-11-25 | yes |
| 23 | https://filmustage.com/pricing/ | Filmustage | commercial_claim | retrieved 2026-11-25 | yes |
| 24 | https://app.studiobinder.com/pricing/ | StudioBinder | commercial_claim | retrieved 2026-11-25 | no (title only) |
| 25 | https://www.reprtoir.com/pricing | Reprtoir | commercial_claim | retrieved 2026-11-25 | yes |
| 26 | https://labelgrid.com/pricing/ | LabelGrid | commercial_claim | retrieved 2026-11-25 | yes |
| 27 | https://www.soundmouse.com/ | Soundmouse | commercial_claim | retrieved 2026-11-25 | yes |
| 28 | https://www.orfium.com/ | Orfium | commercial_claim | retrieved 2026-11-25 | yes |
| 29 | https://www.cuetrak.com/ | Music Reports, Inc. | commercial_claim | retrieved 2026-11-25 | yes (login and terms only) |
| 30 | https://www.opus.pro/pricing | OpusClip | commercial_claim | retrieved 2026-11-25 | yes |
| 31 | https://www.descript.com/pricing | Descript | commercial_claim | retrieved 2026-11-25 | yes |
| 32 | https://www.musicbusinessworldwide.com/the-mlc-has-paid-out-more-than-4-2bn-to-songwriters-and-publishers-to-date-and-will-begin-market-share-distributions-of-unmatched-and-unclaimed-royalties-in-april-2027/ | Music Business Worldwide | trade_press | unknown | no (HTTP 403) |
| 33 | https://blog.themlc.com/press-releases-beta/music-ally-mlc-reveals-4244m-unmatched-us-streaming-royalties | The MLC (repost of Music Ally) | trade_press | unknown | no |
| 34 | https://backlothelp.netflix.com (redirects to studiopartner.netflix.net) | Netflix | official_document | unknown | no (script-rendered) |
| 35 | https://sites.google.com/netflix.com/phpostresourcepage/delivery-specs | Netflix | official_document | unknown | no (login required) |
| 36 | https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02010L0013-20181218 | EUR-Lex (AVMSD consolidated) | regulator_or_standard | 2018-12-18 (consolidated version in the address) | no (empty page) |
| 37 | https://revelator.com/pricing | Revelator | commercial_claim | retrieved 2026-11-25 | no (HTTP 404) |
| 38 | https://support.google.com/youtube/answer/3041024 | YouTube Help (validate metadata) | official_document | unknown | no (search summary only) |
| 39 | https://www.gema.de/en/music-creators/repertoirealt/audiovisual-productions and https://imro.ie/?p=55146 | GEMA, IMRO | regulator_or_standard | unknown | no (search summary only) |
| 40 | https://www.hypebot.com/the-metadata-debt-problem-how-independent-labels-lose-control-of-their-catalogs/ | Hypebot (vendor blog repost) | commercial_claim | unknown | no |

## Queries run

Executed:
1. DDEX ERN 4 release delivery standard metadata errors rejected deliveries DSP
2. UCMR-ADA raportare opere muzicale utilizate producători audiovizual cue sheet fișă muzicală radiodifuzori
3. Netflix Partner Help Center deliverables requirements music cue sheet branded content delivery specifications
4. The MLC unmatched royalties metadata missing songwriter data 2026
5. record label release operations metadata errors delayed release spreadsheet workflow interview Music Business Worldwide OR "Music Ally"
6. partnerhelp.netflixstudios.com "Post Production Branded Delivery Specifications" deliverables list IMF

Refused (shared search budget exhausted):
7. kb.ddex.net ERN "original release date" "release date" changing release date update message deal start date dropouts
8. plasare de produse CNA reguli obligații producători semnalizare "plasare de produse" Codul audiovizual YouTube influenceri publicitate marcare
9. post-production review approval feedback scattered email WhatsApp versions survey editors producers 2026 report
10. short-form clips repurposing long-form video at scale workflow bottleneck creators labels survey 2026 clipping teams

## Dead ends

- Search budget: see section 0. No workaround was used.
- Netflix Partner Help Center: old addresses redirect to partnerhelp.netflixstudios.com and then to studiopartner.netflix.net (Knowledge Hub), which renders by script; the body was unreadable. The QC error glossary address returned 404. The Netflix Google Sites page on delivery specifications requires a Google login.
- Music Business Worldwide returned HTTP 403. EUR-Lex returned an empty page.
- UCMR-ADA's streaming template PDF was unreadable through the fetch tool; it was read from the downloaded copy.
- Vendor pages: StudioBinder pricing (script-rendered, title only), Revelator /pricing (404), Cuetrak (login and terms only), Yamdu pricing (no prices shown), Orfium home page (does not mention Soundmouse).
- Not opened at all: European Audiovisual Observatory, Variety, Deadline, Screen Daily, Music Ally, UPFR and CREDIDAM reporting rules, the CNC film classification procedure, The MLC data quality pages, and the vendors listed at the end of section B.
