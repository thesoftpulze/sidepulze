# SidePulze

Keep your favourite sites open in the browser side panel, one tab each, logged in with your own accounts.

SidePulze opens a side panel with a small tab bar. Each tab is the real website, so you use your own login and the site's own features. Switching tabs doesn't reload anything, so every chat keeps its place. AI chats (ChatGPT, Claude, DeepSeek, Gemini) come built in, and adding your own sites is on the way.

Free and open source under the MIT license, by The SoftPulze.

## Status

Early work in progress (v0.1). What works today:

- Side panel opens from the toolbar icon
- Tab bar with ChatGPT, Claude, DeepSeek and Gemini
- Each site stays loaded while you switch tabs
- Reopening the panel brings back your last tab and the page each site was on

## Try it

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the `extension` folder.
4. Pin SidePulze and click its icon to open the side panel.

Works in Chrome, Edge and Brave (version 116 or newer).

Sign in to each site in a normal tab first. The side panel then uses the same login. See [docs/login-test.md](docs/login-test.md) for what to check.

## Project layout

```
extension/
  manifest.json            Manifest V3
  background/              service worker: opens the panel, sets frame rules
  sidepanel/               the panel UI (tab bar + one iframe per site)
  content/url-reporter.js  runs inside each framed site, reports its page URL
  shared/state.js          what the panel remembers (chrome.storage.local)
  shared/sites.js          built-in sites and the domains each one needs
  shared/frame-rules.js    lets the panel frame sites that refuse framing
  icons/
scripts/
  check.mjs                manifest and syntax check (node scripts/check.mjs)
  make-icons.mjs           regenerates the placeholder icons
docs/
  login-test.md            login test checklist and findings
```

There is no build step and no dependencies: the `extension` folder is what Chrome loads. Run `node scripts/check.mjs` before committing.

## How it frames sites

Most sites send `X-Frame-Options` or a CSP `frame-ancestors` rule so other pages can't embed them. SidePulze removes those two headers with `declarativeNetRequest`, but only for frames the panel itself opens (or that those sites open while signing in). Any other page that tries to frame the same sites is still blocked.

## Releasing

Releases are made by hand from GitHub: open **Actions**, pick **Release**, click **Run workflow** and enter a version like `0.2.0`. The workflow checks the extension, sets that version in `manifest.json`, commits and tags it, and publishes a GitHub release with `sidepulze-vX.Y.Z.zip` attached. That zip is what you load unpacked or upload to the Chrome Web Store.

## License

[MIT](LICENSE)
