// Built-in sites. Each site lists every domain it needs inside the panel:
// the page itself plus the domains it redirects through to sign in.
// `domains` drives the frame rules; the manifest's host_permissions must
// cover the same domains so Chrome treats the frame as first-party.
// `icon` is optional: a fixed icon file on the site itself, for sites whose
// favicon Chrome's cache shows badly (ChatGPT's cached icon can be a white
// logo on a transparent background, which is invisible on a light tab bar).

export const BUILT_IN_SITES = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    icon: 'https://chatgpt.com/favicon.ico',
    domains: ['chatgpt.com', 'openai.com'],
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    domains: ['claude.ai'],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    domains: ['deepseek.com'],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    domains: ['gemini.google.com'],
  },
];

/** Every domain the panel may frame, without duplicates. */
export function frameDomains(sites) {
  return [...new Set(sites.flatMap((site) => site.domains))];
}

/** The built-in site a page belongs to, matched on the site's own host. */
export function siteForUrl(sites, pageUrl) {
  let host;
  try {
    host = new URL(pageUrl).host;
  } catch {
    return null;
  }
  return sites.find((site) => new URL(site.url).host === host) ?? null;
}
