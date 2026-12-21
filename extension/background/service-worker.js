import { frameDomains, matchPatterns } from '../shared/sites.js';
import { loadSites, onSitesChanged } from '../shared/settings.js';
import { hasAccess } from '../shared/permissions.js';
import { applyFrameRules } from './frame-rules.js';
import { applyContentScripts } from './content-scripts.js';

// Clicking the toolbar icon (or pressing the shortcut) opens the side panel.
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('SidePulze: panel behaviour', error));

// Keeps the frame rule and the content script in step with the sites that
// are turned on and that the extension has access to. Runs at install, at
// browser start, and whenever the site list or the granted access changes.
async function sync(sites) {
  const ready = [];
  for (const site of sites) {
    if (site.enabled && (await hasAccess(site))) ready.push(site);
  }
  await applyFrameRules(frameDomains(ready));
  await applyContentScripts(matchPatterns(ready));
}

// Syncs run one after another, never side by side, so two quick changes
// can't register the content script twice.
let queue = Promise.resolve();

function syncFromStorage() {
  queue = queue
    .then(async () => sync(await loadSites()))
    .catch((error) => console.error('SidePulze: sync failed', error));
  return queue;
}

chrome.runtime.onInstalled.addListener(syncFromStorage);
chrome.runtime.onStartup.addListener(syncFromStorage);
onSitesChanged(syncFromStorage);
chrome.permissions.onAdded.addListener(syncFromStorage);
chrome.permissions.onRemoved.addListener(syncFromStorage);

// The panel asks for a sync before it loads a site that was just added or
// allowed, and waits for the answer.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'sidepulze:sync' || sender.id !== chrome.runtime.id) return;
  syncFromStorage().then(() => sendResponse(true));
  return true;
});
