// Access to a site's domains. Chrome only treats a framed site as
// first-party (normal logins, unpartitioned storage) when the extension has
// host access to it, so every site in the panel needs it. The default
// built-ins get it at install; any other site asks when it's added or
// turned on.

import { matchPatterns } from './sites.js';

export function hasAccess(site) {
  return chrome.permissions.contains({ origins: matchPatterns([site]) });
}

/** Asks for access to the given sites. Must run from a click. */
export function requestAccess(sites) {
  return chrome.permissions.request({ origins: matchPatterns(sites) });
}
