# Publishing to the Chrome Web Store

Everything Claude can prepare is in this folder. The steps below are the ones that need you, in order.

## 1. Set up your developer account (once)

1. Turn on 2-Step Verification on the Google account you'll publish with. The Chrome Web Store requires it.
2. Open the developer dashboard: https://chrome.google.com/webstore/devconsole
3. Accept the developer agreement and pay the one-time registration fee.
4. In **Account**, set the publisher name to `The SoftPulze`, add and verify a contact email, and answer the trader question if the dashboard asks it.

## 2. Upload SidePulze

1. Download `sidepulze-v1.1.0.zip` from https://github.com/thesoftpulze/sidepulze/releases/tag/v1.1.0 (don't unzip it).
2. In the dashboard, click **New item** and upload that zip.

## 3. Fill in the tabs

Copy each answer from [listing.md](listing.md).

| Dashboard tab | What to enter |
|---|---|
| Store listing | Description, category, language, website and support links from listing.md. Icon: the 128px icon is read from the zip. |
| Store listing → Graphic assets | Screenshots: `screenshot-1-sites.png`, `screenshot-2-add.png`, plus one or two you take in Chrome (1280×800) of a real site open in the panel. Small promo tile: `promo-tile-440x280.png`. |
| Privacy | Single purpose, one justification per permission, host permission justification, "No" to remote code, no data collected, the three certifications, and the privacy policy URL. |
| Distribution | Free, public, all regions. |

## 4. Submit for review

Click **Submit for review**. Google emails the developer address with the result.

Expect a slower, closer review than usual: SidePulze asks for access to any site you add and changes two response headers so sites load in the panel. The permission justifications in listing.md explain both.

## After it's live

- Put the store link on the website's Download button and in the README.
- For later versions: run the Release action, then upload the new zip under **Package** in the dashboard and submit again.
