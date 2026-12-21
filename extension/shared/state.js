// What the panel remembers between sessions, kept in chrome.storage.local:
//   activeSiteId  the tab that was open last
//   lastUrls      { [siteId]: url } the page each tab was on last

//   reporterSeen  true once any site in the panel has reported in, which
//                 shows the content script runs inside panel frames
//   siteIcons     { [siteId]: url } each site's own icon, found on its page

const KEYS = { active: 'activeSiteId', urls: 'lastUrls', reporter: 'reporterSeen', icons: 'siteIcons' };

export async function loadState() {
  const stored = await chrome.storage.local.get([KEYS.active, KEYS.urls, KEYS.reporter, KEYS.icons]);
  return {
    activeSiteId: stored[KEYS.active] ?? null,
    lastUrls: stored[KEYS.urls] ?? {},
    reporterSeen: stored[KEYS.reporter] === true,
    siteIcons: stored[KEYS.icons] ?? {},
  };
}

export async function saveSiteIcon(siteId, url) {
  const { [KEYS.icons]: icons = {} } = await chrome.storage.local.get(KEYS.icons);
  if (icons[siteId] === url) return;
  await chrome.storage.local.set({ [KEYS.icons]: { ...icons, [siteId]: url } });
}

export async function saveReporterSeen() {
  await chrome.storage.local.set({ [KEYS.reporter]: true });
}

export async function saveActiveSite(siteId) {
  await chrome.storage.local.set({ [KEYS.active]: siteId });
}

export async function saveLastUrl(siteId, url) {
  const { [KEYS.urls]: urls = {} } = await chrome.storage.local.get(KEYS.urls);
  if (urls[siteId] === url) return;
  await chrome.storage.local.set({ [KEYS.urls]: { ...urls, [siteId]: url } });
}

export async function clearLastUrl(siteId) {
  const { [KEYS.urls]: urls = {} } = await chrome.storage.local.get(KEYS.urls);
  if (!(siteId in urls)) return;
  const { [siteId]: _removed, ...rest } = urls;
  await chrome.storage.local.set({ [KEYS.urls]: rest });
}
