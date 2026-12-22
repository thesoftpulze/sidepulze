# Changelog

What changed in each version of SidePulze. New changes go under **Unreleased**; the release action turns that heading into the version number and uses it as the release notes.

## 1.6.1 (2026-12-22)

### Fixed

- No more CORS error in Chrome's extension errors for site icons kept on another host, like Gemini's. SidePulze now only checks an icon's colours when it has access to the icon's host.

## 1.6.0 (2026-12-22)

### Added

- The pop-out window has two widths, Wide and Narrow, switched with an arrow button. Narrow shrinks the window to Chrome's narrowest size and shows your sites as tiles with their names, with every site still loaded; click a tile to open that site wide.
- Set how wide the pop-out window opens in settings, under Pop-Out Window. It now opens 400 pixels wide by default.
- Update check. When SidePulze is installed from a folder, it asks GitHub once a day for the newest version number. If there's a newer one, a dot appears on the settings button and settings links to the update steps. It sends nothing about you or your sites, and you can turn it off under Updates in settings.

### Changed

- When the panel is too narrow for every tab, the tabs that don't fit move into a menu behind a +N button at the end of the tab bar, and the open site always keeps its tab. Before, they were cut off at the edge.
- Add a Site in settings folds away. Click its heading to open it, or use the + button.

## 1.5.0 (2026-12-22)

### Added

- Choose any site's icon: its own icon, one or two letters or an emoji on a coloured square, or a picture from your computer (PNG, JPEG, WebP or SVG). Open the site's ⋯ menu in settings and choose Edit, or Change Icon for a built-in site.
- When two tabs are on the same site, like Claude and Claude Duet, the one you added gets a small letter badge so you can tell them apart.

### Changed

- In the settings site list, Edit and Remove moved into a ⋯ menu at the end of each row, so every switch lines up.

## 1.4.0 (2026-12-22)

### Added

- Tips: a short tour of the tab bar opens the first time you use SidePulze. Skip it, move forward and back, and open it again from Settings > Show Tips.
- Reset to Defaults in settings puts back the built-in sites and removes the ones you added, after asking once more.

### Changed

- Change the order in the settings site list by dragging a site up or down. The arrow buttons are gone; each row has a drag handle, and with the keyboard you focus the handle and press the up or down arrow.

### Fixed

- You can add two pages of the same site, like Claude and Claude Duet on claude.ai, as separate tabs. Only the exact same address counts as already in your list.

## 1.3.0 (2026-12-22)

### Added

- Drag a tab along the tab bar to change the order. A line shows where it will land.

## 1.2.1 (2026-12-22)

### Added

- Back to Side Panel: in the pop-out window, the pop-out button turns into a button that opens the side panel again and closes the window. Opening the side panel any other way also closes the pop-out window, so only one SidePulze runs at a time.

### Changed

- Each release page now ends with install and update steps, and the website's example panel looks like the real one.

### Fixed

- Icons drawn only in white, like ChatGPT's, now sit on a small dark tile in the light theme so you can see them. Icons drawn only in black get a light tile in the dark theme.

## 1.2.0 (2026-12-21)

### Added

- Right-click a tab for a menu: Reload, Go to Start Page, Open in a New Tab, Copy URL, Copy Domain, Move Left or Right, and Turn Off. With the keyboard, focus a tab and press the menu key or Shift+F10.

### Changed

- The extensions page and the store now link to the SidePulze website.
- Titles, headings, buttons and menu items use Title Case, such as "Open in a New Tab".

## 1.1.0 (2026-12-21)

### Added

- Pop-out window: the new button next to settings opens SidePulze in its own window. Minimize it to hide SidePulze and every site stays exactly as you left it, half-typed messages included.

### Removed

- Google Translate, Perplexity and Microsoft Copilot from the built-in sites. They refuse to load inside another page (Google Translate answers with a 403 error), so they can't work in the panel. If you had turned one on, its tab goes away.

### Fixed

- Sites you hadn't visited in a normal tab showed a plain globe instead of their icon. SidePulze now uses the icon from the site's own page once it has loaded in the panel.

### Changed

- Adding a site is quicker: a new **+** button in the tab bar goes straight to the add form, which now sits at the top of settings, shows the address it will open as you type, and opens the new site as soon as it's added.
- The "didn't open in the panel" message waits a little longer before it appears, and has a "Show the page anyway" button for sites that loaded fine but didn't check in.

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
