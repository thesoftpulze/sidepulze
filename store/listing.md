# Chrome Web Store Listing

Text and answers to paste into the Chrome Web Store developer dashboard when submitting SidePulze.

## Store Listing

**Name:** SidePulze

**Summary** (132 characters max):

> Keep any website open in the side panel, one tab each, signed in with your own accounts. Notes, mail, docs, chat. Free and open.

**Category:** Productivity → Tools

**Language:** English

**Description:**

> SidePulze puts the sites you use all day into Chrome's side panel, one tab each, right beside the page you're working on: notes, mail, docs, translation, chat, your team's tools.
>
> Every tab is the real site, signed in with your own account. No extra accounts and no stripped-down versions: you get each site's own features and your own data.
>
> What You Get
> • A tab for each site. Switching tabs never reloads anything, so you keep your place and your half-typed message.
> • Add any website and drag tabs into your order.
> • Right-click a tab to reload it, go back to its start page, or copy its address.
> • AI chats ready to go: ChatGPT, Claude, DeepSeek and Gemini built in, with Grok and Le Chat one switch away.
> • Close the panel and come back later to the same tab and the same page, or pop SidePulze out into its own window and minimize it to keep everything loaded.
> • Export your site list and import it on another browser.
> • Open the panel with Alt+Shift+S, or a shortcut you choose.
> • A short tour of tips the first time you open it, and Reset to Defaults whenever you want a fresh start.
>
> How to Start
> 1. Sign in to your sites in a normal tab, as you always do.
> 2. Click the SidePulze icon. Your sites are waiting in the tab bar, signed in.
>
> Private by Design
> SidePulze has no server, no account and no analytics. Your site list stays in your browser. The code is open source under the MIT license: https://github.com/thesoftpulze/sidepulze
>
> Made by The SoftPulze.

**Website:** https://thesoftpulze.github.io/sidepulze/

**Support:** https://github.com/thesoftpulze/sidepulze/issues

## Privacy Practices

**Single purpose:**

> SidePulze shows websites the user chooses in the browser side panel, one tab per site, so they can use those sites beside the page they're working on.

**Permission justifications:**

| Permission | Justification |
|---|---|
| sidePanel | The extension's whole interface is a side panel. |
| declarativeNetRequest | Removes the X-Frame-Options and Content-Security-Policy response headers, only for frames opened by the SidePulze panel and only on sites the user has turned on, so those sites can be shown in the panel. Pages anywhere else are not affected. |
| scripting | Registers a short content script on the user's chosen sites. It only runs when the page is a frame of the SidePulze panel, and it only sends the page address to the panel, so the panel can reopen the same page and detect sites that failed to load. |
| storage | Saves the user's site list, its order, the last open tab and the last page of each site, locally. |
| favicon | Shows each site's icon in the tab bar from Chrome's favicon cache. |
| Host permissions | Built-in sites that are on by default (ChatGPT/OpenAI, Claude, DeepSeek, Gemini) are requested at install; any other site is requested at runtime when the user adds or turns it on. Host access is needed so Chrome treats the framed site as first-party, which lets the user's normal login work in the panel, and so the frame header rule and content script can apply to it. |

**Remote code:** No, the extension does not use remote code. All JavaScript is packaged with the extension.

**Data usage:** The extension does not collect or transmit any user data. Tick none of the data types. Certify all three statements: no selling of data, no use unrelated to the single purpose, no use for creditworthiness.

**Privacy policy URL:** https://thesoftpulze.github.io/sidepulze/docs/privacy.html

## Images

| Asset | Size | Status |
|---|---|---|
| Store icon | 128×128 | `extension/icons/icon-128.png` |
| Small promo tile | 440×280 | `store/promo-tile-440x280.png` |
| Screenshots | 1280×800, 1 to 5 | `screenshot-1-sites.png`, `screenshot-2-add.png`, `screenshot-3-tips.png` ready; take 1 or 2 more in Chrome |

The three ready screenshots show the real settings view and the tips. Add one or two taken in Chrome at 1280×800 with the panel open beside a real page, for example:

1. A notes or mail site open in the panel beside a page you're working on.
2. An AI chat in the panel, mid-conversation.
