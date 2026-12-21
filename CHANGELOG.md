# Changelog

What changed in each version of SidePulze. New changes go under **Unreleased**; the release action turns that heading into the version number and uses it as the release notes.

## Unreleased

### Added

- Pop-out window: the new button next to settings opens SidePulze in its own window. Minimize it to hide SidePulze and every site stays exactly as you left it, half-typed messages included.

### Removed

- Google Translate from the built-in sites. Google refuses to show it inside another page and answers with a 403 error, so it can't work in the panel. If you had turned it on, its tab goes away.

## 1.0.0 (2026-12-21)

### Added

- Settings inside the panel, opened with the button at the end of the tab bar.
- Add any `https://` site, edit it, remove it, and drag tabs into your order.
- Turn sites on or off. Perplexity, Microsoft Copilot, Grok, Le Chat and Google Translate are now in the list, turned off.
- Export your site list to a file and import it on another browser.
- Keyboard shortcut to open the panel: <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd>, changeable in Chrome.
- The panel reopens on the tab you had open and the page each site was on.
- A clear message, with "Open in a new tab" and "Try again", for sites that refuse to load in the panel.
- An "Allow access" message for sites SidePulze can't reach yet.
- New SidePulze logo and toolbar icon.
- Website and docs at https://thesoftpulze.github.io/sidepulze/

### Fixed

- ChatGPT's tab icon showed blank.

## 0.1.0 (2026-12-21)

### Added

- First test build: a side panel with a tab bar for ChatGPT, Claude, DeepSeek and Gemini, each signed in with your own account and kept loaded while you switch tabs.
