# 44 · Red team of Concept F "clip missions": measurement, fraud, enforcement, rights

Retrieved 2026-11-25. Lens: can views be counted honestly, can points be gamed, what platforms do, what fans may be handed, minors. Marking: **[raw]** = seen in raw text by me; **[sum]** = search or fetch summary; **[41] [42] [43] [40]** = taken from that local note (already sourced there). Searches used: 8 of 10.

**Verdict: build as a feature of something else.** Views are the wrong unit to pay on. The surviving piece is a rights-cleared clip kit attached to a ticket-code ambassador ledger.

## 1. Real test (about 20 minutes, public data, no login, no key)

Sample: 5 YouTube Shorts from the festival channel page, 5 TikTok videos of @beachplease returned by a web search, 6 Instagram shortcodes (1 festival post embedded in a G4Media article, 5 from a Later.com blog; I could not confirm all are Reels).

| Platform | Documented, login-free route | Result | Undocumented route (public page HTML) | Result |
|---|---|---|---|---|
| YouTube | oEmbed `youtube.com/oembed` | 5 of 5 HTTP 200. Keys: title, author, thumbnail, html. **No view count.** | `"viewCount"` in the Shorts page | 5 of 5 exact counts: 2,322 · 2,717 · 754 · 1,594 · 6,265 |
| TikTok | oEmbed `tiktok.com/oembed` | 5 of 5 HTTP 200. Keys: html, embed_product_id, embed_type, provider. **No view count, no title, no author.** | `"playCount"` in the video page JSON | 5 of 5, but **rounded**: 1,200,000 · 1,400,000 · 1,000,000 · 861,200 · 1,500,000 (likes also rounded: 20,900; 118,700). Embed page `/embed/v2/`: no count. |
| Instagram | `graph.facebook.com/.../instagram_oembed` without token | 6 of 6 HTTP 200, only an embed blockquote. **No count.** Legacy `api.instagram.com/oembed`: HTTP 302, empty. | `/reel/<id>/` and `/p/<id>/embed/captioned/` | 6 of 6 returned a generic 538 KB shell titled "Instagram". **No count, no caption.** |

All [raw], run 2026-11-25. Not tested: YouTube Data API (needs a Google project key; I did not create one), TikTok Display API and Instagram Graph API (need app registration and a consenting account).

What the test shows:
- **Documented login-free means return zero view counts on all three platforms.** oEmbed only proves a URL exists.
- The numbers a 24-hour prototype can show without fan login come from reading public pages, which TikTok and YouTube terms forbid as automated extraction [41]. On TikTok those numbers are also rounded to three or four significant digits, so a fan at "1.2M" could be anywhere in a band of about 100,000 views. A points ledger built on that is neither permitted nor exact.
- Instagram gave nothing at all. Reel URLs could not even be listed without login (profile page, profile embed and two searches returned none).
- The honest routes are: YouTube Data API key (public counts, 10,000 units per day [41]); TikTok sandbox, up to 10 accounts, production review "several days to two weeks" [41]; Instagram professional accounts only, after App Review [41].
- Side observation, small biased sample: the festival's own Shorts sit at 754 to 6,265 views, while its search-surfaced TikToks sit near 1 million. YouTube is the only platform a demo can measure cleanly and the one where this audience is thinnest.

## 2. Premises checked

**(1) "Hundreds of real accounts, so nobody can ban you": does not hold.**
- Real accounts only avoid bot rules. TikTok makes "unoriginal or reused material without anything new" ineligible for the For You feed and lists account bans for spam [41, official policy, effective 24 Sep 2026].
- YouTube terms forbid "paying people or providing them with incentives to increase a video's views"; YouTube API policy forbids API clients from offering "incentives, rewards, or other compensation" for sharing content [41] [43]. A points-per-view app that reads the YouTube API is the named case.
- Instagram recommends only the original of identical clips [41, official creator blog, 30 Apr 2024].
- Digiday, press, 25 Nov 2026 [raw]: an operator says "if you look exactly like the other posts, you'll likely be throttled". https://digiday.com/media/the-clipping-economy-is-changing-as-platforms-crack-down-and-creators-seek-control/
- The ban risk lands on fans' personal accounts, and the label carries the legal risk: unlabelled rewarded posts are hidden advertising under Legea 363/2007, fine 20,000 to 100,000 lei on the trader [43].

**(2) "Each fan is motivated because the fan wins": partly, and the motive points the wrong way.**
- Bought views are cheap. A sponsored comparison page (vendor-friendly, 4 Sep 2026) lists Instagram views at $0.001 per 1,000 and YouTube views at $0.39 to $0.61 per 1,000 [raw]. https://pctechmag.com/2026/09/what-is-the-cheapest-smm-panel-in-2026-a-direct-data-backed-answer/ TikTok views at $0.03 to $0.09 per 1,000 on panels [sum, affiliate pages, unverified].
- Fast Lane is priced at 10 EUR [42]. Any reward worth more than the bought views needed to reach it is an arbitrage. The exact break-even depends on the points table, which does not exist yet.
- The paid marketplaces admit the problem. Content Rewards, vendor page, 10 Nov 2026 [raw]: 0 to 100 bot score, human approval before payout, "No guaranteed detection rate", "No audience check ... It doesn't show where viewers are". https://contentrewards.com/articles/clipping-view-fraud A critic in Digiday (same article): "It doesn't have necessary protections to prevent viewbotting or fraud".
- A funded marketplace with a fraud team still holds payouts 3 days and reviews by hand [40]. A hackathon team has neither.

**(3) "The label sees exactly who brings views and from which city": partly.**
- Who: only for fans who connect an account by OAuth, and on Instagram only professional accounts [41].
- Views: yes by API after review; not honestly before (test above).
- City of viewers: no per-video field on TikTok or Instagram; YouTube gives estimated city to the channel owner only and bars cross-channel aggregation [41]. Only the fan's self-declared city is available.

**(4) "The model exists and works": exists yes, works contested.** About $1 per 1,000 views, with fraud, throttling and the Geese backlash [40]. Clout Pact already sells it in Romania, TikTok only, from age 14 [40].

**(5) "AI cutting is the hard part": false.** Klap prices about $0.32 per generated short by API [40]. The hard parts are measurement, fraud, disclosure and rights.

## 3. Rights and minors

- Festival rules forbid attendees from using festival recordings without consent, and the organiser does not show performer or music rights for third-party sets [42]. Performers hold the making-available right and a non-waivable right against substantial modification (Legea 8/1996 arts. 96 to 98) [43]. AI cuts of a foreign headliner's set are the worst case; own-roster music videos and Selly-owned shows are the likely safe set (to confirm in contracts).
- TikTok says businesses cannot use the general music library for commercial use; whether a label's own track in a rewarded fan post is exempt is not stated [41].
- Audience: minimum age 14; Selly said 20% of 2025 attendees were 16 to 17 [42]. Under 16 needs parental authorisation for consent-based account linking (GDPR art. 8, no lower Romanian age); 14 to 17 needs parental approval for a rewards contract [43]. A minor posting disclosed advertising for a festival with alcohol sponsors (Ursus [42]) is a reputational exposure no rule in the concept handles. An 18+ gate removes roughly the youngest fifth of the audience.

## 4. The uncomfortable question

Yes, a configuration of existing tools does most of this today:
- Cutting: Klap or Vizard API. https://klap.app/api
- Paid per-view distribution with account verification and bot scoring: Content Rewards, or Clout Pact in lei [40]. https://contentrewards.com/faqs
- Non-cash reward ledger for festival ambassadors: SocialLadder [40]. https://socialladderapp.com/
- Seeing who reposts the label's audio and video: YouTube Content ID "Track" policy and Shorts report, already available to a Content ID owner [41]. https://support.google.com/youtube/answer/2797370
- Turning the best fan post into measured, city-targeted reach with first-party metrics: TikTok Spark Ads, which run "organic posts made by other creators (with their authorization)" [raw, official help, updated June 2026]. https://ads.tiktok.com/help/article/spark-ads
- Sales attribution: the organiser's existing redemption codes (rules art. 3.13) [42].

Not covered by any of them: one ledger linking a ticket buyer, a declared city, a personal code and inventory rewards across label, creator network and festival.

## 5. Money path

- Organiser pays in marginal-cost inventory (Fast Lane, upgrades, merch). It gains only if rewarded posts sell tickets or streams that would not otherwise happen.
- Sponsors could pay for measured, disclosed creator reach, but only with numbers a sponsor can audit.
- To size it: redemptions per fan code (not views); marginal cost and scarcity of each reward; share of bought views in a pilot; reach of a disclosed, toggled post versus an ordinary one; share of fans who are 18+ and hold a professional Instagram account; tax class of rewards above 600 lei [43]. None of these is public.

## 6. Three-minute demo

- **Real:** one own-rights long video cut into clips by API; a fan page with mission, mandatory disclosure text and a personal ticket code; live YouTube view counts by Data API for team-posted Shorts; TikTok counts for up to 10 team accounts in sandbox; a deliberately bought-view-shaped curve caught by a simple likes-to-views rule on recorded data.
- **Simulated:** hundreds of fans; Instagram entirely; viewer-city map; ticketing redemption; reward fulfilment.

## 7. Strongest surviving version (at most 120 words)

"Clip kit plus code", a module of a fan-ambassador ledger. The organiser uploads only footage it owns; AI proposes clips; the artist side approves. Registered fans aged 18+ receive a clip, a personal ticket code and a required disclosure line, and must add their own edit. Rewards are earned on code redemptions and fixed participation thresholds, capped per fan. Views are read by official APIs where the fan connects, shown as diagnostics, never converted to points. The label boosts the best posts through Spark Ads for measured city-level reach. The organiser sees fan, declared city, posts and tickets sold in one table.

## Not reached

Meta Rights Manager and Instagram insights tested live; YouTube Data API with a key; eMarketer on platforms hiding undisclosed clipping posts (HTTP 403 again); real bought-view pricing on a vendor's own order page; any Romanian enforcement decision.
