// Starts the panel: loads the sites and what was open last, then wires the
// tab bar, the frames and the settings view together.

import { loadSites, onSitesChanged, saveSites } from '../shared/settings.js';
import { loadState } from '../shared/state.js';
import { createTabs } from './tabs.js';
import { createSettingsView } from './settings-view.js';
import { backToSidePanel, closePopout, inPopout, isNarrow, openPopout, setNarrow, trackReturnWindow } from './popout.js';
import { showTips, tipsSeen } from './tips.js';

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

let siteIcons = {};
let pendingSiteId = null;
const settingsView = createSettingsView({
  getSites: () => sites,
  getIcons: () => siteIcons,
  // A newly added site opens straight away, once the site list updates.
  onAdded: (siteId) => (pendingSiteId = siteId),
  onShowTips: () => {
    showSettings(false);
    showTips({ inPopout });
  },
});

async function init() {
  const [loadedSites, state] = await Promise.all([loadSites(), loadState()]);
  sites = loadedSites;
  siteIcons = state.siteIcons;

  const tabs = createTabs({
    tabBar: document.getElementById('tab-bar'),
    moreButton: document.getElementById('more-tabs'),
    frames,
    lastUrls: state.lastUrls,
    siteIcons: state.siteIcons,
    reporterSeen: state.reporterSeen,
    onOpenSettings: showSettings,
    onTurnOff: (siteId) => saveSites(sites.map((site) => (site.id === siteId ? { ...site, enabled: false } : site))),
    // Moves a tab past the neighbour that many places away, among the sites
    // that are turned on (from the tab menu, or by dragging the tab).
    onMove: (siteId, offset) => {
      const shown = sites.filter((site) => site.enabled);
      const neighbour = shown[shown.findIndex((site) => site.id === siteId) + offset];
      if (!neighbour) return;
      const order = [...sites];
      const from = order.findIndex((site) => site.id === siteId);
      const [moved] = order.splice(from, 1);
      const to = order.findIndex((site) => site.id === neighbour.id) + (offset > 0 ? 1 : 0);
      order.splice(to, 0, moved);
      saveSites(order);
    },
    beforeLoad: syncRules,
  });

  settingsButton.addEventListener('click', () => showSettings(settingsPanel.hidden));
  document.getElementById('add-button').addEventListener('click', () => {
    showSettings(true);
    settingsPanel.scrollTop = 0;
    settingsView.focusAdd();
  });

  // In the side panel, the pop-out button opens SidePulze in its own window
  // and closes the panel. In that window the same button goes back to the
  // side panel. Opening the side panel closes any pop-out window, so only one
  // SidePulze runs at a time.
  const popoutButton = document.getElementById('popout-button');
  if (inPopout) {
    document.title = 'SidePulze';
    document.body.classList.add('in-popout');
    const label = 'Back to Side Panel';
    popoutButton.title = label;
    popoutButton.querySelector('.visually-hidden').textContent = label;
    trackReturnWindow();
    popoutButton.addEventListener('click', async () => {
      try {
        if (!(await backToSidePanel())) {
          popoutButton.title = 'Open a Browser Window First';
        }
      } catch (error) {
        console.warn('SidePulze: could not open the side panel', error);
      }
    });
    // Wide and Narrow: one button switches the window between your sites and
    // a thin strip of their icons. Clicking an icon in the strip opens the
    // window wide again on that site.
    const widthButton = document.getElementById('width-button');
    widthButton.hidden = false;
    const showWidthLabel = () => {
      const label = isNarrow() ? 'Wide' : 'Narrow';
      widthButton.title = label;
      widthButton.querySelector('.visually-hidden').textContent = label;
    };
    showWidthLabel();
    window.addEventListener('resize', showWidthLabel);
    widthButton.addEventListener('click', () => setNarrow(!isNarrow()).catch(() => {}));
    document.getElementById('tab-bar').addEventListener('click', (event) => {
      if (isNarrow() && event.target.closest('.tab')) setNarrow(false).catch(() => {});
    });
  } else {
    closePopout();
    popoutButton.addEventListener('click', async () => {
      await openPopout();
      window.close();
    });
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'sidepulze:page') tabs.handleReport(message.siteId, message.url, message.icon);
  });

  onSitesChanged(async (nextSites) => {
    sites = nextSites;
    await syncRules();
    tabs.setSites(sites.filter((site) => site.enabled));
    if (pendingSiteId) {
      showSettings(false);
      tabs.activate(pendingSiteId);
      pendingSiteId = null;
    } else if (!settingsPanel.hidden) {
      settingsView.render();
    }
  });

  tabs.setSites(sites.filter((site) => site.enabled), state.activeSiteId);

  // The tips open by themselves once, the first time the panel opens.
  if (!(await tipsSeen())) setTimeout(() => showTips({ inPopout }), 400);
}

init();
