# V1 Test Checklist

Run this in **Chrome**, **Edge** and **Brave** before releasing v1. Use a fresh profile in each browser if you can, so you see what a new user sees. Mark each line pass or fail and note anything odd.

## Install

- [ ] Load the extension unpacked (or the release zip). No errors on its card in the extensions page.
- [ ] The toolbar icon shows the SidePulze logo. Clicking it opens the side panel.
- [ ] Alt+Shift+S opens the panel (or the browser picked another shortcut, which settings shows).

## Built-in Sites

For ChatGPT, Claude, DeepSeek and Gemini, after signing in to each in a normal tab:

- [ ] The tab icon shows (ChatGPT's included).
- [ ] The site loads signed in. Sending a message gets a reply.
- [ ] Switching to another tab and back keeps the conversation without reloading.

## Remembered State

- [ ] Open a specific chat in two sites, close the panel, reopen it: same tab, same chats.
- [ ] Restart the browser and open the panel: same again.

## Narrow Tab Bar

- [ ] Drag the side panel narrow: tabs that don't fit go behind a +N button; widening it brings them back.
- [ ] The +N menu lists the hidden sites with their icons; picking one opens it and keeps its tab in the bar.
- [ ] In the pop-out's Narrow layout there is no +N button; every site shows as a tile.

## Reorder Tabs

- [ ] Drag a tab to another place in the tab bar: a teal line shows where it lands, and the order sticks after closing and reopening the panel.
- [ ] Dropping a tab on itself, or next to where it already is, changes nothing.

## Tips

- [ ] On a fresh install (or after Reset to Defaults), the tips open by themselves and point at each part of the tab bar in turn.
- [ ] Next, Back, the arrow keys, Skip Tips and Esc all work, and the tips don't open again on the next visit.
- [ ] Settings > Show Tips opens them again from the first tip.

## Settings List Order

- [ ] Drag a site up or down in the settings list: a line shows where it lands, and the tab bar follows.
- [ ] Focus a row's handle with Tab and press the up or down arrow: the site moves and the handle keeps focus.

## Site Icons and the ⋯ Menu

- [ ] Every site row ends with its switch and a ⋯ button, and the switches line up.
- [ ] ⋯ on a built-in site offers Change Icon; on an added site, Edit and Remove. Remove asks once more.
- [ ] Add a second page of a site you already have (like claude.ai/duet): its tab gets a letter badge.
- [ ] Change an icon to letters with a colour, then to a picture, then back to Site's Own; the tab and the list follow, and the choice survives reopening the panel and an export and import.

## Reset to Defaults

- [ ] Reset to Defaults asks once more (Reset Now or Keep My Sites). Keep My Sites changes nothing.
- [ ] Reset Now brings back the built-in sites in their first order, removes added sites, and the tips open again.

## Pop-out Window

- [ ] The pop-out button opens SidePulze in its own window at the right of the screen and closes the side panel.
- [ ] Type a message in a site, minimize the window, restore it: the message is still there and nothing reloaded.
- [ ] Clicking the pop-out button again (from the side panel) brings back the same window, not a second one.
- [ ] In the pop-out window, the same button reads Back to Side Panel. Clicking it opens the side panel in the last browser window you used and closes the pop-out window.
- [ ] With the pop-out window open, opening the side panel from the toolbar or with the shortcut closes the pop-out window.

## Pop-Out Widths

- [ ] The pop-out window opens 400 pixels wide, or at the Wide Width set in settings.
- [ ] The arrow button shrinks the window to Chrome's narrowest size, showing sites as tiles with names, keeping its right edge in place; nothing reloads.
- [ ] Clicking a tile opens the window wide on that site; the arrow button also goes back to wide.

## Update Check

- [ ] Loaded from a folder, settings shows an Updates group with Check for Updates on.
- [ ] With an older version in the folder (edit the manifest's version to 1.0.0 and reload), opening the panel shows the orange dot on the settings button and "SidePulze x.y.z is out" at the top of settings; both links open.
- [ ] Check Now with the current version says you have the newest version.
- [ ] Turning Check for Updates off hides the dot and the note, and reopening the panel makes no request (DevTools Network tab of the panel).

## Settings

- [ ] Add a Site is folded; clicking its heading opens it, and + opens it and puts the cursor in the address box.

- [x] Turn Grok on: the browser asks for access; after Allow, its tab appears. Loads (Ashok, 2026-12-22).
- [x] Turn Le Chat on and note whether it loads. Loads (Ashok, 2026-12-22).
- [ ] Turn a built-in off: its tab disappears. Turn it back on: it returns.
- [ ] Add a site (for example `notion.so`): access prompt, new tab at the end, the site loads.
- [ ] Edit the site's address: the tab reloads on the new address.
- [ ] Drag a site to a new place: the tab bar follows the order, and the order survives reopening the panel.
- [ ] Remove the added site: its tab goes away.
- [ ] Export sites, change something, import the file: the list comes back as exported.
- [ ] Turn every site off: the panel shows "No sites are turned on" with an Open settings button.

## Sites That Don't Load

- [ ] Add a site that refuses to be framed with its own code (try `web.whatsapp.com`). After a few seconds the panel says it didn't open, with Open in a new tab and Try again.
- [ ] Open in a new tab opens the site in a normal tab.
- [ ] Remove the site's access in the extension's details page, then open its tab: the panel shows Allow access, and allowing it loads the site.

## Dark Mode

- [ ] With the system in dark mode, the tab bar and settings are dark and readable.

## Results

| Browser | Version | Result | Notes |
|---|---|---|---|
| Chrome | | | |
| Edge | | | |
| Brave | | | |
