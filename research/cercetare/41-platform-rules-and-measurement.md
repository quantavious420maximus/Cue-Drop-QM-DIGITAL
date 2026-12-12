# 41 · Platform rules and measurement for "clip missions" (Concept F)

Retrieved 2026-11-25. Marking: **[raw]** = seen in raw page text; **[sum]** = as summarised by the fetch or search tool (Meta pages refused direct fetch, so most Meta items are [sum]). Source type in brackets.

## (a) Incentivised posting

**TikTok**
- Branded content = content that "promotes or reviews a third-party brand or its products or services in exchange for payment or any other incentive", including a product "gifted to you". "When posting branded content, you must enable the commercial content disclosure toggle." Effective 30 October 2026. [raw, official policy] https://www.tiktok.com/legal/page/global/bc-policy/en
  Consequence: a fan paid in points, fast entry or merchandise for posting a label's clip is posting branded content and must switch the toggle on.
- Not allowed: "the trade of services that artificially boost engagement or trick the recommendation system"; spam such as "Using automation to run many accounts or send repetitive content" and "Buying or selling followers or engagement for financial gain". Sanctions listed: "Ban your account", restrict posting, search and For You feed (FYF). Released 25 Aug 2026, effective 24 Sep 2026. [raw, official policy] https://www.tiktok.com/community-guidelines/en/integrity-authenticity
- EEA terms forbid "inauthentic commercial behaviours such as operating spam or impersonation accounts". Last updated July 2026. [raw] https://www.tiktok.com/legal/page/eea/terms-of-service/en

**YouTube**
- Terms (dated 5 Jan 2022) forbid to "cause or encourage any inaccurate measurements of genuine user engagement with the Service, including by paying people or providing them with incentives to increase a video's views, likes, or dislikes". [raw, official terms] https://www.youtube.com/static?template=terms&gl=RO&hl=en  This wording reads directly onto points-per-view; how YouTube applies it to people who post (rather than watch) is not stated.
- Fake engagement policy: engagement is illegitimate "when the sole purpose of the engagement is financial gain"; "content that solely exists to incentivize viewers for engagement" is prohibited. [raw] https://support.google.com/youtube/answer/3399767?hl=en
- Spam policy example: "offering rewards in exchange for likes, views, or subscribers"; also "coordinated mass-production". [raw] https://support.google.com/youtube/answer/2801973?hl=en
- Disclosure: "If you feature branded content, sponsorships, endorsements, or other commercial relationships in your videos, you have to let YouTube know by selecting the paid promotion button". [raw] https://support.google.com/youtube/answer/154235?hl=en
- Contest rules: "You and any third-party may not manipulate metrics ... numbers of views, likes, dislikes, or subscribers." [raw] https://support.google.com/youtube/answer/1620498?hl=en

**Instagram / Meta**
- Branded content is content featuring or influenced by a partner "for an exchange of value"; creators must use the paid partnership label. [sum, search snippets of Meta help pages; policy text not opened] https://help.instagram.com/1695974997209192 · https://www.facebook.com/business/help/221149188908254
- Spam standard bars "selling, buying, or exchanging for engagement, such as likes, shares, views, follows", and restricts accounts showing "posting repetitive content". [sum, search snippet] https://transparency.meta.com/policies/community-standards/spam/

## (b) Duplicate and unoriginal content

- **TikTok**: "Content is also ineligible for the FYF if it includes unoriginal or reused material without anything new." FYF-ineligible example: "Reused or unoriginal content posted without creative edits, such as clips that show someone else's watermark or logo". Circumvention includes "Spreading violative content across multiple accounts". [raw, guidelines effective 24 Sep 2026] same URL as above.
- **Instagram** (30 April 2024): "when we find two or more identical pieces of content on Instagram, we will only recommend the original one"; accounts that "repeatedly post content from other Instagram users that they didn't create or enhance in a material way" lose recommendation eligibility; no numeric threshold on the page. [sum, official creator blog] https://creators.instagram.com/recommendations-and-originality  Extension to photos and carousels on 30 April 2026: press only, not opened (HTTP 403). https://petapixel.com/2026-04-30/new-instagram-policies-target-reposted-content/
- **YouTube**: 15 July 2025, "repetitious content" renamed "inauthentic content", covering content that is "repetitive or mass-produced"; reused content = repurposing "without adding significant original commentary, substantive modifications". These are monetisation rules. [raw] https://support.google.com/youtube/answer/1311392?hl=en  Shorts: views of "Non-original Shorts, such as unedited clips from others' movies or TV shows" do not count for revenue sharing. [raw] https://support.google.com/youtube/answer/12504220?hl=en
- Effect: 30 identical AI cuts posted by hundreds of accounts is the pattern all three name. The stated penalty is mostly loss of recommendation or monetisation, with bans for spam.
- Press (Digiday, 18 May 2026): not marking a paid clip as an ad "will run afoul of platforms' terms of service and the FTC's disclosure rules". [raw, press] https://digiday.com/media/the-case-for-and-against-clipping/

## (c) Music and rights

- **YouTube**: on a Content ID match the owner's setting "Blocks", "Monetizes the video by running ads against it and sometimes sharing revenue with the uploader" or "Tracks the video's viewership statistics". [raw] https://support.google.com/youtube/answer/2797370?hl=en  "Shorts longer than one minute that have an active copyright claim, regardless of the policy, will be blocked". [raw] https://support.google.com/youtube/answer/13486873?hl=en  Songs added outside the Shorts audio tool "are eligible for standard Content ID claims and copyright removal requests"; rights holders get a Shorts report. [raw] https://support.google.com/youtube/answer/13053317?hl=en  A label that is the Content ID owner can therefore track fan uploads itself, without any new app.
- **TikTok**: "Businesses cannot use the general music library for commercial usage" and should use the Commercial Music Library for organic content, ads and "Branded content". [raw, official ads help] https://ads.tiktok.com/help/article/commercial-music-library?lang=en  Whether a label's own recording, posted by a fan as branded content, is exempt: not stated; needs the label's TikTok licence terms.
- **Instagram**: "certain business accounts and certain types of posts do not have access to the library" so licensed music "is not used for commercial purposes". [sum, search snippet] https://help.instagram.com/402084904469945
- Who earns on TikTok and Instagram when fans post a label's sound: not found on official pages.

## (d) Measurement

| | Endpoint and field | Access before real users | Limits |
|---|---|---|---|
| TikTok | Login Kit + Display API, scope `video.list` ("Read a user's public videos"), video object `view_count`, `like_count`, `comment_count`, `share_count` [raw] https://developers.tiktok.com/doc/tiktok-api-scopes · https://developers.tiktok.com/doc/tiktok-api-v2-video-object | App review: "several days to two weeks"; "Apps that are still in development or testing will not be approved"; demo video and a live website with privacy policy required [raw] https://developers.tiktok.com/doc/getting-started-faq · https://developers.tiktok.com/doc/app-review-guidelines | Sandbox without review: "up to 10 accounts", up to 5 sandboxes [raw] https://developers.tiktok.com/doc/add-a-sandbox · 600 requests per minute per endpoint [raw] https://developers.tiktok.com/doc/tiktok-api-v2-rate-limit |
| Instagram | Media insights `views`, `reach`, `shares` for Reels; scopes `instagram_business_basic`, `instagram_business_manage_insights` [sum] https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights | "your app users must have an Instagram professional account" (personal accounts not covered); Advanced Access needs App Review and Business Verification; no review only for a business you own or manage; review duration not published (forum reports of 10 to 13 days are anecdotes) [sum] https://developers.facebook.com/docs/instagram-platform/overview · https://developers.facebook.com/docs/instagram-platform/app-review | Data "delayed up to 48 hours" [sum] |
| YouTube | Data API `videos.list`, `statistics.viewCount` [raw] https://developers.google.com/youtube/v3/docs/videos | Public statistics need only a project key, no fan login (standard use; quota page [raw]). Owner analytics need OAuth: testing mode "up to 100 test users"; sensitive-scope verification estimate "10 Business days" [raw] https://support.google.com/cloud/answer/15549945 · https://support.google.com/cloud/answer/13463817 | "10,000 units per day", a read "usually costs 1 unit"; more needs a compliance audit [raw] https://developers.google.com/youtube/v3/getting-started |

- Basic Display API (personal Instagram accounts) ended 4 December 2024. [sum, official blog via search] https://developers.facebook.com/blog/post/2024/09/04/update-on-instagram-basic-display-api
- Without login: TikTok and YouTube oEmbed return embed HTML (YouTube also title and author); neither returned a view count in a live test today. [raw] https://developers.tiktok.com/doc/embed-videos  Instagram oEmbed: 1,000 requests per hour, and use for analytics is expressly excluded. [sum] https://developers.facebook.com/docs/instagram-platform/oembed
- Scraping: TikTok terms forbid to "extract any data or content from the Platform using any automated system"; YouTube terms forbid access by "robots, botnets or scrapers"; YouTube developer policies forbid scraping. [raw] Instagram terms forbid collecting information "in an automated way without our express permission". [sum]
- YouTube developer policies: "Do not aggregate API Data except ... channels that are under the same content owner", and no "new or derived data or metrics". [raw] https://developers.google.com/youtube/terms/developer-policies  A cross-fan leaderboard built on YouTube API data conflicts with this as written.

## (e) Location

- TikTok Display API video object: no location field. [raw] TikTok Business API audience-country fields: third-party connector docs only, not verified.
- Instagram: no geographic breakdown per media item; account-level `follower_demographics` and `engaged_audience_demographics` by city or country, professional accounts only, not returned under 100 followers or 100 engagements, "top 45" only. [sum] https://developers.facebook.com/docs/instagram-platform/api-reference/instagram-user/insights
- YouTube Analytics API: dimension `city`, "The estimated city", data from 1 January 2022, channel-owner OAuth; the city report takes "0 or 1 video" and at most 250 rows. [raw] https://developers.google.com/youtube/analytics/dimensions · https://developers.google.com/youtube/analytics/channel_reports

## (f) Minors

- TikTok: "You can only use the Platform if you are 13 years or older". [raw] Google account minimum for Romania: "16+"; YouTube terms shown for Romania: "at least 16 years old", under 18 needs parental permission. [raw] https://support.google.com/accounts/answer/1350409?hl=en  Instagram: at least 13. [sum] https://help.instagram.com/517920941588885
- A minimum age for posting branded content: not found on any of the three. TikTok's policy restricts some branded categories to adult audiences (energy drinks "must not feature children"). [raw]

## Verdict

| Claim | Verdict | Deciding rule |
|---|---|---|
| (1) "hundreds of real accounts, so nobody can ban you" | **Does not hold** | Real accounts avoid the bot rules only. Reward-for-posting is branded content needing disclosure on all three; YouTube terms name "incentives to increase a video's views"; TikTok makes reused clips FYF-ineligible and lists account bans for spam; Instagram recommends only the original of identical clips. Likely outcome is suppressed reach, with ban risk carried by the fans. |
| (3) "the label sees exactly who brings views and from which city" | **Partly holds** | Who and how many views: yes for fans who connect (TikTok `view_count`, YouTube `viewCount`; Instagram professional accounts only). Viewer city: no per-video field on TikTok or Instagram; YouTube gives estimated city to the channel owner, and its policy bars cross-channel aggregation. The fan's own city can only be self-declared. |

## 24-hour demo

- **Real, no review**: YouTube view counts for any public Short by URL (API key, 10,000 units per day); TikTok view counts for up to 10 team-owned accounts in a sandbox; YouTube city report for up to 100 listed test users; link validation by oEmbed.
- **Must simulate**: hundreds of fans; TikTok at production scale (review takes days to two weeks and rejects unfinished apps); Instagram (professional accounts, review, 48-hour delay); viewer-city maps for TikTok and Instagram; reward redemption.

Not reached: Meta policy text in raw form; whether YouTube scopes are classed sensitive; TikTok in-app analytics location detail; the eMarketer report on platforms hiding undisclosed clipping posts (HTTP 403). Searches used: 16 of 22.
