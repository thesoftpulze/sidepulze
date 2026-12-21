// Starts the panel: loads the sites and what was open last, then wires the
// tab bar, the frames and the settings view together.

import { loadSites, onSitesChanged } from '../shared/settings.js';
import { loadState } from '../shared/state.js';
import { createTabs } from './tabs.js';
import { createSettingsView } from './settings-view.js';

const settingsButton = document.getElementById('settings-button');
const settingsPanel = document.getElementById('settings');
const frames = document.getElementById('frames');

let sites = [];

function showSettings(open) {
  settingsPanel.hidden = !open;
  frames.hidden = open;
  settingsButton.setAttribute('aria-pressed', String(open));
  if (open) settingsView.render();
}

// Asks the background worker to apply the frame rule and content script
// for the current sites, so a newly added site loads correctly.
function syncRules() {
  return chrome.runtime.sendMessage({ type: 'sidepulze:sync' }).catch(() => {});
}

const settingsView = createSettingsView({ getSites: () => sites });

async function init() {
  const [loadedSites, state] = await Promise.all([loadSites(), loadState()]);
  sites = loadedSites;

  const tabs = createTabs({
    tabBar: document.getElementById('tab-bar'),
    frames,
    lastUrls: state.lastUrls,
    reporterSeen: state.reporterSeen,
    onOpenSettings: showSettings,
    beforeLoad: syncRules,
  });

  settingsButton.addEventListener('click', () => showSettings(settingsPanel.hidden));

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'sidepulze:page') tabs.handleReport(message.siteId, message.url);
  });

  onSitesChanged(async (nextSites) => {
    sites = nextSites;
    await syncRules();
    tabs.setSites(sites.filter((site) => site.enabled));
    if (!settingsPanel.hidden) settingsView.render();
  });

  tabs.setSites(sites.filter((site) => site.enabled), state.activeSiteId);
}

init();
