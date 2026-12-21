import { BUILT_IN_SITES, frameDomains } from '../shared/sites.js';
import { applyFrameRules } from '../shared/frame-rules.js';

// Clicking the toolbar icon opens the side panel.
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('SidePulze: panel behaviour', error));

async function syncRules() {
  await applyFrameRules(frameDomains(BUILT_IN_SITES));
}

chrome.runtime.onInstalled.addListener(syncRules);
chrome.runtime.onStartup.addListener(syncRules);
