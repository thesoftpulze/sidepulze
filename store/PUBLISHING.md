# Publishing to the Chrome Web Store

Everything Claude can prepare is in this folder. The steps below are the ones that need you, in order.

## 1. Set Up Your Developer Account (Once)

1. Turn on 2-Step Verification on the Google account you'll publish with. The Chrome Web Store requires it.
2. Open the developer dashboard: https://chrome.google.com/webstore/devconsole
3. Accept the developer agreement and pay the one-time registration fee.
4. In **Account**, set the publisher name to `The SoftPulze`, add and verify a contact email, and answer the trader question if the dashboard asks it.

## 2. Upload SidePulze

1. Download `sidepulze-v1.6.0.zip` from https://github.com/thesoftpulze/sidepulze/releases/tag/v1.6.0 (don't unzip it).
2. In the dashboard, click **New item** and upload that zip.

## 3. Fill in the Tabs

Copy each answer from [listing.md](listing.md).

| Dashboard tab | What to enter |
|---|---|
| Store listing | Description, category, language, website and support links from listing.md. Icon: the 128px icon is read from the zip. |
| Store listing → Graphic assets | Screenshots: `screenshot-1-sites.png`, `screenshot-2-add.png`, `screenshot-3-tips.png`, plus one or two you take in Chrome (1280×800) of a real site open in the panel. Small promo tile: `promo-tile-440x280.png`. |
| Privacy | Single purpose, one justification per permission, host permission justification, "No" to remote code, no data collected, the three certifications, and the privacy policy URL. |
| Distribution | Free, public, all regions. |

## 4. Submit for Review

Click **Submit for review**. Google emails the developer address with the result.

Expect a slower, closer review than usual: SidePulze asks for access to any site you add and changes two response headers so sites load in the panel. The permission justifications in listing.md explain both.

## After It's Live

- Send Claude the store link, to put on the website's Download button and in the README.
- For later versions, either upload each new zip under **Package** in the dashboard and submit it, or set up automatic store updates below.

## Automatic Store Updates (Optional)

Once the first version is in the store, the Release action can send every new version to the store and submit it for review by itself. It needs five secrets in the repo, under **Settings → Secrets and variables → Actions**:

| Secret | Where it comes from |
|---|---|
| `CWS_PUBLISHER_ID` | Developer dashboard → **Publisher → Settings** |
| `CWS_EXTENSION_ID` | The item's **Package** tab (32 letters) |
| `CWS_CLIENT_ID` and `CWS_CLIENT_SECRET` | A Google Cloud project with the **Chrome Web Store API** turned on: create an OAuth client of type **Web application** with `https://developers.google.com/oauthplayground` as a redirect address |
| `CWS_REFRESH_TOKEN` | In the OAuth Playground (gear icon → use your own client ID and secret), authorize the scope `https://www.googleapis.com/auth/chromewebstore` and exchange the code for a refresh token |

Google's own steps: https://developer.chrome.com/docs/webstore/using-api

Without these secrets the Release action skips the store and only makes the GitHub release.
