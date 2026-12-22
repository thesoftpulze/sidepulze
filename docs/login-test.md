# Login Test (Step 1)

Goal: find out whether ChatGPT, Claude, DeepSeek and Gemini work inside the side panel with your own login.

## What Was Checked from the Build Side

| Site | Blocks framing? | Panel handles it? |
|------|-----------------|-------------------|
| Claude | Yes: `frame-ancestors 'self'` in its CSP (checked 2026-12-21) | Yes, the frame rule removes it |
| ChatGPT | Not checked (couldn't reach it from the build machine) | The same rule covers it |
| DeepSeek | Not checked (couldn't reach it from the build machine) | The same rule covers it |
| Gemini | Not checked (couldn't reach it from the build machine) | The same rule covers it |

What Chrome does with cookies here, from Chrome's [Storage and cookies](https://developer.chrome.com/docs/extensions/develop/concepts/storage-and-cookies) page:

- When the top page is the extension (as in the side panel), third-party cookies are never blocked in its frames.
- With host permissions for a site, the framed site gets its normal, unpartitioned storage, and its requests count as same-site. So your normal login cookies should be used.
- That is why the manifest lists host permissions for every built-in site's domains. A site you add later will need its own permission too.

## Known Risks

1. **Signing in inside the panel.** Google refuses sign-in inside frames, and some sites' sign-in pages may do the same. Sign in in a normal tab first; the panel then reuses that login.
2. **Sites that check whether they're framed.** A site can refuse to run when it sees it's inside a frame, using its own script. Header removal can't fix that.
3. **Bot checks.** Cloudflare or similar checks may behave differently inside a frame and could loop.
4. **Password manager.** Chrome's password manager doesn't fill forms inside the side panel (reported on the Chromium extensions group), so another reason to sign in in a normal tab.
5. **Missing helper domains.** If a site loads part of itself from a domain the manifest doesn't list, that part may lose its cookies. The fix is adding that domain to the site's `domains` and the manifest.
6. **Removing the site's CSP.** The rule drops the whole CSP header in panel frames, not just `frame-ancestors`, because Chrome can't edit one directive. This only applies inside the panel.

## Checklist for Your Own Chrome

Load the extension (see the README), then for each site:

1. Sign in to the site in a normal tab first.
2. Open the side panel and click the site's tab.
3. Does the page load at all, or is it blank or showing an error?
4. Are you signed in, or does it ask you to sign in again?
5. Send a short message. Does a reply come back?
6. Switch to another tab and back. Is the chat still there without reloading?
7. Close the side panel and open it again. Are you still signed in?

If a page is blank: right-click inside the panel, choose **Inspect**, and copy any red errors from the Console tab.

## Results

Tested by Ashok in Chrome on 2026-12-21 with v0.1.0.

| Site | Result | Notes |
|------|--------|-------|
| ChatGPT | Works | Signed in, replies come back. Tab icon showed blank; fixed by finding the page's own icon, and a white icon now gets a dark tile (v1.2.1) |
| Claude | Works | Signed in, replies come back |
| DeepSeek | Works | Signed in, replies come back |
| Gemini | Works | Signed in, replies come back |
| Grok | Works | Tested by Ashok on 2026-12-22 (v1.2.1) |
| Le Chat | Works | Tested by Ashok on 2026-12-22 (v1.2.1) |

All sites: each loads only when its tab is first opened, and switching tabs keeps the page as it was. Closing and reopening the panel kept the logins but loaded every site fresh. The next release should reopen your last tab on the page each site was on (not yet tested).
