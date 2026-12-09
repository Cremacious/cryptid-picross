# Ads setup (AdMob) and App Store changes

The free version shows a 320x50 banner on Home, Expeditions, each region's puzzle list and
under the puzzle board, plus an optional rewarded ad ("watch an ad for one more hint") that is
only offered when a player taps Hint with none left. A full-screen (interstitial) ad shows
after every 3rd solved puzzle, as the player leaves the reveal, never during play: at most one
every 4 minutes, none in a new player's first 5 solves. After every other interstitial a
"Remove ads forever for $1.99?" popup offers the unlock (cadence lives in
`src/ads/interstitialPolicy.ts`). The $1.99 "Unlock Everything" purchase (`bundle.all`, RevenueCat entitlement `bundle`)
removes every ad, at once, mid-session too.

**Until the steps below are done the app shows Google's test ads.** Test ads are labelled
"Test Ad" and earn nothing. Never submit to App Review with the test IDs still in `app.json`.

## 1. AdMob account and app

1. Sign in at <https://admob.google.com> with the Google account you want paid to.
2. Payments: add your address and tax info (needed before AdMob pays out; the first payment
   comes once you pass the payment threshold).
3. **Apps → Add app → iOS**. If the app isn't live yet, answer "No" to "Is the app listed on a
   supported app store?" and name it `Picross: Cryptozoology`. You can link the App Store
   listing later, after release (AdMob limits ad serving until the app is linked/reviewed).
4. Copy the **App ID** (looks like `ca-app-pub-1234567890123456~1234567890`, with a `~`).

## 2. Ad units (three of them)

In the app → **Ad units → Add ad unit**:

| Unit | Format | Name suggestion | Settings |
| --- | --- | --- | --- |
| Banner | Banner | `ios-banner` | defaults |
| Rewarded | Rewarded | `ios-rewarded-hint` | Reward amount `1`, reward item `hint` |
| Interstitial | Interstitial | `ios-interstitial-between-puzzles` | defaults; frequency capping off (the app caps it) |

Copy each **Ad unit ID** (looks like `ca-app-pub-1234567890123456/1234567890`, with a `/`).

## 3. Privacy & messaging (consent forms)

AdMob → **Privacy & messaging**:
1. **European regulations (GDPR)**: create a message for the app, publish it. Without one,
   no ads serve to EEA/UK players.
2. **US state regulations**: create and publish one too.
3. **IDFA explainer** (optional): you can skip this; the app already shows Apple's tracking
   prompt itself, right after the first-launch intro.

The app shows whichever of these Google says is needed, then the Apple tracking prompt.
Players can reopen the Google form from Settings → Ad privacy choices.

## 4. Put the IDs in `app.json`

```jsonc
"plugins": [
  ["react-native-google-mobile-ads", {
    "iosAppId": "ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY",   // ← your App ID (the ~ one)
    ...
  }],
],
"extra": {
  "admob": {
    "iosBannerAdUnitId": "ca-app-pub-XXXXXXXXXXXXXXXX/1111111111",   // ← banner unit
    "iosRewardedAdUnitId": "ca-app-pub-XXXXXXXXXXXXXXXX/2222222222", // ← rewarded unit
    "iosInterstitialAdUnitId": "ca-app-pub-XXXXXXXXXXXXXXXX/3333333333", // ← interstitial unit
  }
}
```

Leave the Android values alone until there's an Android release. Then rebuild with EAS: the
App ID is baked into the native Info.plist, so a JS-only update is not enough.

While testing your own builds with real IDs, **don't tap your own ads** (AdMob can suspend the
account for invalid clicks). Add your iPhone as a test device instead: AdMob → Settings →
Test devices → add your device's IDFA (Settings → Privacy → Tracking must be allowed).

## 5. app-ads.txt

AdMob → Apps → your app → **app-ads.txt** shows a one-line record. It has to be served from the
root of the domain you put as the "Marketing URL" / developer website in App Store Connect,
e.g. `https://cremacious.github.io/app-ads.txt` (this needs the `cremacious.github.io` user-site
repo; a project page at `/cryptid-picross/` doesn't count). Ads serve without it, but AdMob
warns and fill is lower.

## 6. App Store Connect changes you have to make

**App Privacy** (App Store Connect → your app → App Privacy → Edit). Keep the existing
Purchase History and Device ID answers, and add what the Google Mobile Ads SDK collects
(this matches Google's own guidance for the SDK):

| Data type | Collected | Linked to the user? | Used for tracking? | Purposes |
| --- | --- | --- | --- | --- |
| Identifiers → **Device ID** (now also the IDFA) | Yes | No | **Yes** | Third-Party Advertising, Analytics |
| Location → **Coarse Location** | Yes | No | **Yes** | Third-Party Advertising, Analytics |
| Usage Data → **Product Interaction** | Yes | No | **Yes** | Third-Party Advertising, Analytics |
| Usage Data → **Advertising Data** | Yes | No | **Yes** | Third-Party Advertising, Analytics |
| Diagnostics → **Crash Data**, **Performance Data**, **Other Diagnostic Data** | Yes | No | No | Analytics |
| Purchases → **Purchase History** (unchanged) | Yes | No | No | App Functionality |

So "Data Used to Track You" is no longer empty. That is expected for any app with AdMob.

**Age rating questionnaire**: the "Advertising" / "Third-party advertising" answer becomes
**Yes**. The app still targets 4+ (the app asks AdMob for PG-and-under creatives only).

**Privacy Policy URL**: unchanged, but the updated page (`docs/privacy-policy/`) must be
merged to `main` so GitHub Pages serves the version that mentions AdMob before you submit.

**In-app purchase description**: change it to mention ads again, e.g.
`Unlock all 5 regions and remove ads.`

**App Review notes**: use the updated block in `docs/app-store-listing.md`.

## 7. Check it on a TestFlight build

- First launch: intro → Home → (EEA only: Google consent form) → Apple tracking prompt.
- Home, Expeditions, a region list and a puzzle each show a banner pinned to the bottom.
- Use all 3 hints, tap Hint again: an "Out of hints" sheet offers an ad. Watch it to the end:
  the hint key shows `1`. Close it early: no hint.
- Solve 6+ puzzles in total, then keep solving: after every 3rd solve, leaving the reveal shows
  a full-screen test ad (at most one per 4 minutes). After the 2nd one, a "Remove ads forever"
  popup appears; its button opens the paywall.
- Buy the unlock (sandbox): every banner disappears straight away, Settings loses the
  Remove ads / Ad privacy rows, the hint key never shows `AD`, and no full-screen ads or
  upsell popups appear.
