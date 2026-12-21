// Built-in sites. Each site lists every domain it needs inside the panel:
// the page itself plus the domains it redirects through to sign in.
// `domains` drives the frame rules; the manifest's host_permissions must
// cover the same domains so Chrome treats the frame as first-party.

export const BUILT_IN_SITES = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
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
