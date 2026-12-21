import { BUILT_IN_SITES, siteForUrl } from '../shared/sites.js';
import { loadState, saveActiveSite, saveLastUrl } from '../shared/state.js';

// Permissions a framed site may use. Clipboard is for copy buttons in
// chat apps, microphone for voice input.
const FRAME_ALLOW = 'clipboard-read; clipboard-write; microphone; fullscreen';

const tabBar = document.getElementById('tab-bar');
const frames = document.getElementById('frames');

// One iframe per site, created the first time its tab is opened and then
// kept alive. Switching tabs only hides and shows frames, so every site
// keeps its page, scroll position and half-typed message.
const loadedFrames = new Map();
let activeId = null;
let lastUrls = {};

function faviconUrl(pageUrl) {
  const url = new URL(chrome.runtime.getURL('/_favicon/'));
  url.searchParams.set('pageUrl', pageUrl);
  url.searchParams.set('size', '32');
  return url.toString();
}

function renderTab(site) {
  const button = document.createElement('button');
  button.className = 'tab';
  button.type = 'button';
  button.role = 'tab';
  button.title = site.name;
  button.dataset.siteId = site.id;
  button.setAttribute('aria-selected', 'false');

  const icon = document.createElement('img');
  icon.alt = site.name;
  icon.src = site.icon ?? faviconUrl(site.url);
  if (site.icon) {
    // If the site's own icon file fails, fall back to Chrome's cached one.
    icon.addEventListener('error', () => (icon.src = faviconUrl(site.url)), { once: true });
  }
  button.append(icon);

  button.addEventListener('click', () => activate(site));
  return button;
}

function frameFor(site) {
  let frame = loadedFrames.get(site.id);
  if (!frame) {
    frame = document.createElement('iframe');
    frame.src = lastUrls[site.id] ?? site.url;
    frame.title = site.name;
    frame.allow = FRAME_ALLOW;
    frames.append(frame);
    loadedFrames.set(site.id, frame);
  }
  return frame;
}

function activate(site) {
  if (activeId === site.id) return;
  activeId = site.id;
  saveActiveSite(site.id);

  const current = frameFor(site);
  for (const frame of loadedFrames.values()) {
    frame.hidden = frame !== current;
  }
  for (const tab of tabBar.children) {
    tab.setAttribute('aria-selected', String(tab.dataset.siteId === site.id));
  }
}

// Each framed site reports the page it's on (see content/url-reporter.js),
// so reopening the panel returns to the same chat. Only pages on the site's
// own host are saved, so a sign-in page is never what reopens.
chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== 'sidepulze:page-url') return;
  const site = siteForUrl(BUILT_IN_SITES, message.url);
  if (!site) return;
  lastUrls[site.id] = message.url;
  saveLastUrl(site.id, message.url);
});

async function init(sites) {
  const state = await loadState();
  lastUrls = state.lastUrls;

  tabBar.replaceChildren(...sites.map(renderTab));
  const start = sites.find((site) => site.id === state.activeSiteId) ?? sites[0];
  if (start) activate(start);
}

init(BUILT_IN_SITES);
