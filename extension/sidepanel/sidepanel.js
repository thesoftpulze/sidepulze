import { BUILT_IN_SITES } from '../shared/sites.js';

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
  icon.src = faviconUrl(site.url);
  icon.alt = site.name;
  button.append(icon);

  button.addEventListener('click', () => activate(site));
  return button;
}

function frameFor(site) {
  let frame = loadedFrames.get(site.id);
  if (!frame) {
    frame = document.createElement('iframe');
    frame.src = site.url;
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

  const current = frameFor(site);
  for (const frame of loadedFrames.values()) {
    frame.hidden = frame !== current;
  }
  for (const tab of tabBar.children) {
    tab.setAttribute('aria-selected', String(tab.dataset.siteId === site.id));
  }
}

function init(sites) {
  tabBar.replaceChildren(...sites.map(renderTab));
  if (sites.length) activate(sites[0]);
}

init(BUILT_IN_SITES);
