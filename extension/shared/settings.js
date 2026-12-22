// The user's site list: which sites are in the panel, in what order, and
// whether each is on. Stored in chrome.storage.local under `sites`.
//
// Stored entries stay small. A built-in entry is { id, builtIn: true,
// enabled }; its name, URL and domains always come from BUILT_IN_SITES, so
// updates to the built-ins reach existing installs. A custom entry holds
// the whole site: { id, name, url, domains, enabled }. Either kind can also
// carry customIcon, the icon the user chose (see cleanCustomIcon).

import { BUILT_IN_SITES, hostOf } from './sites.js';

const KEY = 'sites';
const EXPORT_FORMAT = 'sidepulze-sites';
const EXPORT_VERSION = 1;

const builtInById = new Map(BUILT_IN_SITES.map((site) => [site.id, site]));

function defaultEntries() {
  return BUILT_IN_SITES.map(({ id, enabled }) => ({ id, builtIn: true, enabled }));
}

/** Stored entries plus any built-ins added since they were saved. */
function withNewBuiltIns(entries) {
  const known = new Set(entries.map((entry) => entry.id));
  const added = BUILT_IN_SITES.filter((site) => !known.has(site.id)).map(({ id }) => ({
    id,
    builtIn: true,
    enabled: false,
  }));
  return [...entries.filter((entry) => !entry.builtIn || builtInById.has(entry.id)), ...added];
}

/** Turns stored entries into full sites, in order. */
function resolve(entries) {
  return entries.map((entry) =>
    entry.builtIn
      ? { ...builtInById.get(entry.id), builtIn: true, enabled: entry.enabled, customIcon: cleanCustomIcon(entry.customIcon) }
      : { ...entry, builtIn: false, customIcon: cleanCustomIcon(entry.customIcon) },
  );
}

/** Colours a letter icon can have, from the brand and a few clear ones. */
export const ICON_COLORS = ['#17203d', '#12a594', '#3d63dd', '#7b5cd6', '#d4483b', '#f5a524'];
const MAX_IMAGE_LENGTH = 40000;

/**
 * The icon a user chose for a site, checked: { text, color } for one or two
 * letters or an emoji on a coloured square, or { image } for a small picture
 * stored as a PNG data address. Anything else gives null (the site's own icon).
 */
export function cleanCustomIcon(icon) {
  if (!icon || typeof icon !== 'object') return null;
  if (typeof icon.image === 'string') {
    return icon.image.startsWith('data:image/png;base64,') && icon.image.length <= MAX_IMAGE_LENGTH
      ? { image: icon.image }
      : null;
  }
  if (typeof icon.text === 'string') {
    const text = [...new Intl.Segmenter().segment(icon.text.trim())].slice(0, 2).map((part) => part.segment).join('');
    if (!text) return null;
    const color = ICON_COLORS.includes(icon.color) ? icon.color : ICON_COLORS[0];
    return { text, color };
  }
  return null;
}

function toEntry(site) {
  const customIcon = cleanCustomIcon(site.customIcon);
  const base = site.builtIn
    ? { id: site.id, builtIn: true, enabled: site.enabled }
    : {
        id: site.id,
        name: site.name,
        url: site.url,
        domains: site.domains,
        enabled: site.enabled,
      };
  return customIcon ? { ...base, customIcon } : base;
}

/** All sites, in tab order, with `enabled` and `builtIn` set. */
export async function loadSites() {
  const { [KEY]: stored } = await chrome.storage.local.get(KEY);
  return resolve(withNewBuiltIns(Array.isArray(stored) ? stored : defaultEntries()));
}

export async function saveSites(sites) {
  await chrome.storage.local.set({ [KEY]: sites.map(toEntry) });
}

/** Calls `listener(sites)` whenever the site list changes. */
export function onSitesChanged(listener) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && KEY in changes) loadSites().then(listener);
  });
}

/**
 * Checks what the user typed in the add or edit form and returns a custom
 * site, or throws an Error whose message is shown to the user.
 */
export function buildCustomSite({ name, url }, existing = {}) {
  let address = url.trim();
  if (!address) throw new Error('Enter the address of the site.');
  if (!/^[a-z]+:\/\//i.test(address)) address = `https://${address}`;

  const host = hostOf(address);
  if (!host || new URL(address).protocol !== 'https:') {
    throw new Error('Enter a web address that starts with https://');
  }
  const hostname = new URL(address).hostname;

  return {
    id: existing.id ?? `custom-${crypto.randomUUID()}`,
    name: name.trim() || hostname.replace(/^www\./, ''),
    url: address,
    domains: [hostname],
    enabled: existing.enabled ?? true,
    builtIn: false,
    customIcon: cleanCustomIcon(existing.customIcon),
  };
}

/** The JSON text for "Export sites". */
export function exportSites(sites) {
  return JSON.stringify(
    { format: EXPORT_FORMAT, version: EXPORT_VERSION, sites: sites.map(toEntry) },
    null,
    2,
  );
}

/**
 * Reads an exported file's text and returns the site list it holds, or
 * throws an Error whose message is shown to the user.
 */
export function importSites(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file isn't valid JSON.");
  }
  if (data?.format !== EXPORT_FORMAT || !Array.isArray(data.sites)) {
    throw new Error("This file isn't a SidePulze site list.");
  }

  const entries = [];
  const seen = new Set();
  for (const entry of data.sites) {
    if (!entry || typeof entry.id !== 'string' || seen.has(entry.id)) continue;
    if (entry.builtIn) {
      if (!builtInById.has(entry.id)) continue;
      entries.push(toEntry({ id: entry.id, builtIn: true, enabled: entry.enabled !== false, customIcon: entry.customIcon }));
    } else {
      try {
        const site = buildCustomSite(
          { name: String(entry.name ?? ''), url: String(entry.url ?? '') },
          {
            id: entry.id.startsWith('custom-') ? entry.id : undefined,
            enabled: entry.enabled !== false,
            customIcon: entry.customIcon,
          },
        );
        entries.push(toEntry(site));
      } catch {
        continue; // Skip entries with a bad address rather than failing the import.
      }
    }
    seen.add(entry.id);
  }
  return resolve(withNewBuiltIns(entries));
}
