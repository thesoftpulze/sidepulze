// Built-in sites and small helpers for working with any site.
//
// A site is { id, name, url, domains, icon? }.
//   url      the page the tab opens first
//   domains  every domain the site needs inside the panel: its own plus the
//            ones it redirects through. They drive the frame rule, the
//            content script and the access the extension asks for.
//   icon     optional fixed icon file on the site itself, for sites whose
//            favicon Chrome's cache shows badly (ChatGPT's cached icon can
//            be a white logo, invisible on a light tab bar).
//
// `enabled` is the default for a fresh install. The first four were tested
// in Chrome on 2026-12-21; the rest are off until someone turns them on.
// Removed after testing in Chrome on 2026-12-21, because they refuse to
// load inside the panel: Google Translate (Google answers 403 to requests
// from inside a frame), Perplexity and Microsoft Copilot.

export const BUILT_IN_SITES = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    icon: 'https://chatgpt.com/favicon.ico',
    domains: ['chatgpt.com', 'openai.com'],
    enabled: true,
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    domains: ['claude.ai'],
    enabled: true,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    domains: ['deepseek.com'],
    enabled: true,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    domains: ['gemini.google.com'],
    enabled: true,
  },
  {
    id: 'grok',
    name: 'Grok',
    url: 'https://grok.com/',
    domains: ['grok.com'],
    enabled: false,
  },
  {
    id: 'lechat',
    name: 'Le Chat',
    url: 'https://chat.mistral.ai/chat',
    domains: ['chat.mistral.ai'],
    enabled: false,
  },
];

/** The host of a URL, or null if it isn't a valid web URL. */
export function hostOf(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.host : null;
  } catch {
    return null;
  }
}

/**
 * Match patterns that cover every domain of the given sites. `*.domain`
 * also matches the domain itself, so one pattern per domain is enough.
 */
export function matchPatterns(sites) {
  return [...new Set(sites.flatMap((site) => site.domains.map((domain) => `https://*.${domain}/*`)))];
}

/** Every domain the given sites need, without duplicates. */
export function frameDomains(sites) {
  return [...new Set(sites.flatMap((site) => site.domains))];
}
