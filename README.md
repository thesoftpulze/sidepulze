<p align="center">
  <img src="brand/sidepulze-mark.svg" width="96" height="96" alt="SidePulze logo" />
</p>

<h1 align="center">SidePulze</h1>

<p align="center">
  Any site you need, open beside every page.<br />
  <a href="https://thesoftpulze.github.io/sidepulze/">Website</a> ·
  <a href="https://thesoftpulze.github.io/sidepulze/docs/">Docs</a> ·
  <a href="CHANGELOG.md">What's new</a> ·
  <a href="https://github.com/thesoftpulze/sidepulze/releases/latest">Download</a>
</p>

SidePulze keeps the sites you use all day in Chrome's side panel, one tab each: notes, mail, docs, translation, chat, your own dashboards. Every tab is the real site, signed in with your own account, so you get all its features and your own data. Switching tabs never reloads anything, and reopening the panel brings you back to the same tab and page.

Free and open source under the MIT license, by The SoftPulze.

## Features

- A tab for each site, kept loaded while the panel is open
- Add any `https://` site, edit it, remove it, and drag tabs into your order
- AI chats ready to go: ChatGPT, Claude, DeepSeek and Gemini built in; Grok and Le Chat one switch away
- Remembers your last tab and the page each site was on
- Pop-out window you can minimize, so every site stays loaded exactly as you left it
- Export and import your site list
- Opens with <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd>, or a shortcut you pick
- A clear message, with an "Open in a new tab" button, for sites that refuse to load in the panel
- No server, no account, no analytics

## Install

SidePulze isn't in the Chrome Web Store yet.

1. Download `sidepulze-vX.Y.Z.zip` from the [latest release](https://github.com/thesoftpulze/sidepulze/releases/latest) and unzip it into a folder you'll keep, such as `SidePulze`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Sign in to your sites in a normal tab, then click the SidePulze icon.

More in the [getting started guide](https://thesoftpulze.github.io/sidepulze/docs/).

## Update

Chrome doesn't update SidePulze by itself until it's in the Chrome Web Store. Your sites stay as long as you keep loading SidePulze from the same folder.

1. Download the new `sidepulze-vX.Y.Z.zip` from the [latest release](https://github.com/thesoftpulze/sidepulze/releases/latest).
2. Copy its files into your SidePulze folder, replacing the old ones.
3. Open `chrome://extensions` and click the reload arrow on SidePulze.

Step by step for Mac, Windows and Linux, and what to do if your sites are gone: [Updating SidePulze](https://thesoftpulze.github.io/sidepulze/docs/updating.html).

## Develop

There is no build step and there are no dependencies. The `extension` folder is what Chrome loads.

```
extension/
  manifest.json            Manifest V3
  background/              service worker: frame rule and content script follow your site list
  sidepanel/               the panel: tab bar, frames, settings view
  shared/                  built-in sites, settings storage, remembered state, permissions
  content/url-reporter.js  runs inside each site in the panel, reports the page it's on
brand/                     logo files (scripts/render-icons.mjs draws the toolbar icons from them)
site/                      the website and docs, published to GitHub Pages
scripts/check.mjs          manifest, permissions and syntax check
docs/login-test.md         the first login test and its results
```

Run `node scripts/check.mjs` before committing. See [Releasing and contributing](https://thesoftpulze.github.io/sidepulze/docs/contributing.html) for more.

## Releasing

Add your changes under **Unreleased** in [CHANGELOG.md](CHANGELOG.md). Then open **Actions → Release → Run workflow** on GitHub and enter a version like `1.0.1`. The workflow checks the extension, sets that version in `manifest.json`, turns **Unreleased** into the version and date, commits and tags it, and publishes a GitHub release with the zip attached and the changelog entry as its notes.

The website publishes itself from `site/` on every push to `main` that changes it.

## License

[MIT](LICENSE)
