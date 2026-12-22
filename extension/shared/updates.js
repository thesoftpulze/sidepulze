// The update check. While SidePulze is installed from a folder, Chrome can't
// update it, so at most once a day the panel asks GitHub for the newest
// release number and says so when there's a newer one. Nothing about the
// user or their sites is sent: it's a plain request for public release info.
// A store install updates itself, so it never checks. Settings can turn the
// check off.

const ENABLED_KEY = 'updateCheck';
const INFO_KEY = 'updateInfo';
const DAY = 24 * 60 * 60 * 1000;
const LATEST_URL = 'https://api.github.com/repos/thesoftpulze/sidepulze/releases/latest';

export const UPDATING_URL = 'https://thesoftpulze.github.io/sidepulze/docs/updating.html';
export const CHANGELOG_URL = 'https://thesoftpulze.github.io/sidepulze/changelog.html';

export function currentVersion() {
  return chrome.runtime.getManifest().version;
}

/** True when SidePulze was loaded from a folder rather than a store. */
export async function installedFromFolder() {
  try {
    return (await chrome.management.getSelf()).installType === 'development';
  } catch {
    return false;
  }
}

export async function updateCheckEnabled() {
  const { [ENABLED_KEY]: enabled } = await chrome.storage.local.get(ENABLED_KEY);
  return enabled !== false;
}

export async function setUpdateCheck(enabled) {
  await chrome.storage.local.set({ [ENABLED_KEY]: enabled });
  if (!enabled) await chrome.storage.local.remove(INFO_KEY);
}

/** -1, 0 or 1 for two version numbers like 1.10.2 and 1.9.0. */
export function compareVersions(a, b) {
  const pa = String(a).split('.').map((part) => parseInt(part, 10) || 0);
  const pb = String(b).split('.').map((part) => parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff) return Math.sign(diff);
  }
  return 0;
}

/**
 * The newest release, from a check made in the last day or a new one.
 * Returns { latest, newer, checkedAt, failed } or null when the check is off, not
 * needed, or GitHub couldn't be reached.
 */
export async function checkForUpdate({ force = false } = {}) {
  if (!(await updateCheckEnabled()) || !(await installedFromFolder())) return null;
  const { [INFO_KEY]: saved } = await chrome.storage.local.get(INFO_KEY);
  let info = saved;
  let failed = false;
  if (force || !info || Date.now() - (info.checkedAt ?? 0) > DAY) {
    try {
      const response = await fetch(LATEST_URL, {
        headers: { Accept: 'application/vnd.github+json' },
        credentials: 'omit',
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
      const { tag_name: tag } = await response.json();
      const latest = String(tag ?? '').replace(/^v/, '');
      if (!/^\d+\.\d+\.\d+$/.test(latest)) throw new Error('No version in the release');
      info = { latest, checkedAt: Date.now() };
      await chrome.storage.local.set({ [INFO_KEY]: info });
    } catch {
      // Offline or blocked: keep the last answer and try again next time.
      if (!info) return null;
      failed = true;
    }
  }
  return { ...info, failed, newer: compareVersions(info.latest, currentVersion()) > 0 };
}
