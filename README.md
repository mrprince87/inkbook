# InkBook

**A tournament companion for Disney Lorcana players** · [Download on the App Store](https://apps.apple.com/us/app/id6794263817)

I’m Alessio Nicolai. I built InkBook around the few minutes players have between rounds. They need to find their next table, check how their friends are doing and get back to the game. After the event, the same results can help them decide which matchups to practice.

<!-- gallery -->
<p align="center">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/72/e3/b8/72e3b8a6-b6d1-fa46-f168-ebd32a68abe5/01-home.png/320x480bb.jpg" width="31%" alt="InkBook on iPhone, App Store screenshot 1">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/f8/05/dc/f805dc42-0e60-5698-0514-bbae9e4202ca/03-standings.png/320x480bb.jpg" width="31%" alt="InkBook on iPhone, App Store screenshot 3">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/4d/89/a1/4d89a14e-e4ab-481a-3824-88d218864a34/06-dlc-london-win-rates.png/320x480bb.jpg" width="31%" alt="InkBook on iPhone, App Store screenshot 6">
</p>

<details>
<summary>More App Store screenshots</summary>

<p align="center">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/58/3f/3e/583f3e27-3c83-ac9e-87d7-262d270654cd/02-lore-counter.png/320x480bb.jpg" width="31%" alt="InkBook on iPhone, App Store screenshot 2">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/03/96/fe/0396feac-a625-96bd-3fee-0fdfed897087/04-share-recap.png/320x480bb.jpg" width="31%" alt="InkBook on iPhone, App Store screenshot 4">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/04/0a/a9/040aa9ff-9338-5d2e-f43c-2b26463cfe92/05-explore-stores.png/320x480bb.jpg" width="31%" alt="InkBook on iPhone, App Store screenshot 5">
</p>

</details>
<!-- /gallery -->

## Three decisions behind the product

### Put the next table on the home screen

When a new round starts, a player needs one pairing out of a room full of matches. InkBook puts the opponent, table number and round timer together. Players can pin a tournament to keep it in view while following friends at other events. The full standings and tiebreakers are a tap away.

### Give a win rate some context

A deck winning 6 of 10 matches and another winning 600 of 1,000 both show 60%. I wanted players to see how much evidence sits behind each number.

InkBook shows the record and match count alongside the percentage. It flags estimates with a wide confidence interval and lets players compare specific deck matchups. Players can also filter by tournament stage to see how the field changes as the event progresses.

### Let players choose what leaves the app

A player might want to share a tournament finish while keeping their deck choice or their opponents’ names private. I built a recap card with a preview, optional deck colors and aliases for opponents. Private match notes stay in the player’s own history.

## My role

I took InkBook from product design through release and ongoing operation. My work spans tournament data quality, statistical analysis, mobile interaction design and release management.

| Area | Work |
| --- | --- |
| Data engineering | Bring schedules, pairings and results together as events progress. Account for incomplete results and corrections. |
| Analytics | Define which matches contribute to comparisons, test edge cases and communicate uncertainty to players. |
| Product engineering | Connect live event tracking, a two-player score counter and post-event analysis in one mobile experience. |

**Technology** · TypeScript, React Native, Expo, Next.js, PostgreSQL and Supabase

<!-- release -->
## Latest iOS release

**1.1.17** · December 24, 2026

- Tutorial for Home feed added
- Option to Follow stores
- Follow players in tournaments
- Friend QR code share
- Pin tournaments in Home feed
- Tournament quick switcher added to Home feed
- Additional filters in Meta Stats
- iPhone Duo compatibility
- Bug fixes

[Release history](RELEASES.md) · US App Store listing verified in December 2026
<!-- /release -->

---

This repository contains my case study and the script that refreshes the screenshots and release notes from Apple’s US storefront. The application source is private.

InkBook is an unofficial companion app. It is not published, endorsed or specifically approved by Disney or Ravensburger.
