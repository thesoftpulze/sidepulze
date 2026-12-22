// The tab bar and the frames behind it.
//
// Each site gets one iframe, created the first time its tab is opened and
// then kept alive. Switching tabs only hides and shows frames, so every
// site keeps its page, scroll position and half-typed message.
//
// A site that doesn't load shows a short message instead of a blank frame:
// either the extension has no access to it yet, or the site refused to be
// shown in the panel (no report from content/url-reporter.js after load).
// The second check only runs once some site has reported in at least once,
// so a browser that doesn't run the script in panel frames never sees a
// false "didn't open" message.

import { hostOf } from '../shared/sites.js';
import { hasAccess, requestAccess } from '../shared/permissions.js';
import { clearLastUrl, saveActiveSite, saveLastUrl, saveReporterSeen, saveSiteIcon } from '../shared/state.js';
import { siteIcon } from './site-icon.js';
import { showMenu } from './context-menu.js';

// Permissions a framed site may use. Clipboard is for copy buttons in
// chat apps, microphone for voice input.
const FRAME_ALLOW = 'clipboard-read; clipboard-write; microphone; fullscreen';

// How long after a frame's load event the site has to report in before
// the panel says it didn't open.
const LOAD_GRACE_MS = 6000;

/** Whether a page belongs to the site itself, not a sign-in page elsewhere. */
function isOwnPage(site, pageUrl) {
  const base = hostOf(site.url)?.replace(/^www\./, '');
  const host = hostOf(pageUrl);
  return Boolean(base && host && (host === base || host.endsWith(`.${base}`)));
}

export function createTabs({ tabBar, moreButton, frames, lastUrls, siteIcons, reporterSeen, onOpenSettings, onTurnOff, onMove, beforeLoad }) {
  const views = new Map(); // site id -> { site, frame, notice, lastReport, timer, url }
  let sites = [];
  let activeId = null;
  let dragId = null; // the tab being dragged to a new place

  function clearDropMarks() {
    for (const tab of tabBar.querySelectorAll('.drop-before, .drop-after')) {
      tab.classList.remove('drop-before', 'drop-after');
    }
  }

  // Drag a tab along the bar to change the order. The tab lands before or
  // after the one it is dropped on, depending on which half it was over.
  function addDragAndDrop(button, site) {
    button.draggable = true;
    button.addEventListener('dragstart', (event) => {
      dragId = site.id;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', site.name);
      button.classList.add('dragging');
    });
    button.addEventListener('dragend', () => {
      dragId = null;
      button.classList.remove('dragging');
      clearDropMarks();
    });
    button.addEventListener('dragover', (event) => {
      if (!dragId || dragId === site.id) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      const box = button.getBoundingClientRect();
      const after = event.clientX > box.left + box.width / 2;
      clearDropMarks();
      button.classList.add(after ? 'drop-after' : 'drop-before');
    });
    button.addEventListener('dragleave', () => button.classList.remove('drop-before', 'drop-after'));
    button.addEventListener('drop', (event) => {
      if (!dragId || dragId === site.id) return;
      event.preventDefault();
      const after = button.classList.contains('drop-after');
      clearDropMarks();
      const from = sites.findIndex((item) => item.id === dragId);
      let to = sites.findIndex((item) => item.id === site.id) + (after ? 1 : 0);
      if (from < to) to -= 1;
      if (from >= 0 && to !== from) onMove(dragId, to - from);
    });
  }

  // When two tabs are on the same site, they usually show the same icon.
  // A site the user added then gets a small badge with the first letter of
  // its name, unless they chose its icon themselves.
  function sharesSite(site) {
    if (site.builtIn || site.customIcon) return false;
    const host = hostOf(site.url)?.replace(/^www\./, '');
    return sites.some((other) => other.id !== site.id && hostOf(other.url)?.replace(/^www\./, '') === host);
  }

  function tabFace(site, icon) {
    const face = [siteIcon(site, 'tab-icon', icon)];
    // The name shows only in the pop-out window's narrow layout.
    const name = document.createElement('span');
    name.className = 'tab-name';
    name.setAttribute('aria-hidden', 'true');
    name.textContent = site.name;
    face.push(name);
    if (sharesSite(site)) {
      const badge = document.createElement('span');
      badge.className = 'tab-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = [...site.name.trim()][0]?.toUpperCase() ?? '';
      face.push(badge);
    }
    return face;
  }

  function renderTab(site) {
    const button = document.createElement('button');
    button.className = 'tab';
    button.type = 'button';
    button.role = 'tab';
    button.title = site.name;
    button.dataset.siteId = site.id;
    button.setAttribute('aria-selected', String(site.id === activeId));

    button.setAttribute('aria-label', site.name);
    button.append(...tabFace(site, siteIcons[site.id]));
    addDragAndDrop(button, site);
    button.addEventListener('click', () => {
      onOpenSettings(false);
      activate(site.id);
    });
    button.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      openTabMenu(site.id, event.clientX, event.clientY, button);
    });
    button.addEventListener('keydown', (event) => {
      if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
        event.preventDefault();
        const box = button.getBoundingClientRect();
        openTabMenu(site.id, box.left, box.bottom + 4, button);
      }
    });
    return button;
  }

  // When the panel is too narrow for every tab, the tabs that don't fit
  // move into a menu behind the "more" button at the end of the bar. The
  // open site always keeps its place in the bar.
  function fitTabs() {
    const tabs = [...tabBar.children];
    for (const tab of tabs) tab.hidden = false;
    moreButton.hidden = true;
    // The pop-out's narrow layout shows every site as a tile.
    if (!tabs.length || getComputedStyle(tabBar).display === 'grid') return;
    if (tabBar.scrollWidth <= tabBar.clientWidth + 1) return;

    moreButton.hidden = false;
    const gap = parseFloat(getComputedStyle(tabBar).columnGap) || 0;
    const fit = Math.max(1, Math.floor((tabBar.clientWidth + gap) / (tabs[0].offsetWidth + gap)));
    let shown = tabs.slice(0, fit);
    const active = tabs.find((tab) => tab.dataset.siteId === activeId);
    if (active && !shown.includes(active)) shown = [...shown.slice(0, fit - 1), active];
    for (const tab of tabs) tab.hidden = !shown.includes(tab);

    const hiddenCount = tabs.length - shown.length;
    moreButton.querySelector('.more-count').textContent = `+${hiddenCount}`;
    const label = hiddenCount === 1 ? '1 More Site' : `${hiddenCount} More Sites`;
    moreButton.title = label;
    moreButton.querySelector('.more-label').textContent = label;
  }

  moreButton.addEventListener('click', () => {
    const hiddenIds = new Set([...tabBar.children].filter((tab) => tab.hidden).map((tab) => tab.dataset.siteId));
    const box = moreButton.getBoundingClientRect();
    showMenu(
      box.right - 180,
      box.bottom + 4,
      sites
        .filter((site) => hiddenIds.has(site.id))
        .map((site) => ({
          label: site.name,
          icon: siteIcon(site, 'menu-icon', siteIcons[site.id]),
          run: () => {
            onOpenSettings(false);
            activate(site.id);
          },
        })),
      moreButton,
    );
  });

  // Fit the tabs again whenever the bar changes width.
  new ResizeObserver(() => fitTabs()).observe(tabBar.parentElement);

  function showNotice(view, { title, text, actions }) {
    view.notice?.remove();
    const notice = document.createElement('div');
    notice.className = 'notice';
    notice.hidden = view.site.id !== activeId;

    const heading = document.createElement('h2');
    heading.textContent = title;
    const body = document.createElement('p');
    body.textContent = text;
    const row = document.createElement('div');
    row.className = 'button-row';
    for (const { label, primary, run } of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = primary ? 'button primary' : 'button';
      button.textContent = label;
      button.addEventListener('click', run);
      row.append(button);
    }
    notice.append(heading, body, row);
    frames.append(notice);
    view.notice = notice;
    if (view.frame) view.frame.hidden = true;
  }

  function clearNotice(view) {
    view.notice?.remove();
    view.notice = null;
    if (view.frame) view.frame.hidden = view.site.id !== activeId;
  }

  function openInNewTab(view) {
    chrome.tabs.create({ url: view.url ?? lastUrls[view.site.id] ?? view.site.url });
  }

  function showBlocked(view) {
    showNotice(view, {
      title: `${view.site.name} Didn't Open in the Panel`,
      text:
        'Some sites refuse to be shown inside other pages, and sign-in pages often do too. ' +
        'Open it in a new tab, sign in there if you need to, then try again here.',
      actions: [
        { label: 'Open in a New Tab', primary: true, run: () => openInNewTab(view) },
        { label: 'Try Again', run: () => reload(view) },
        { label: 'Show the Page Anyway', run: () => clearNotice(view) },
      ],
    });
  }

  function showNeedsAccess(view) {
    const host = hostOf(view.site.url);
    showNotice(view, {
      title: `Allow SidePulze to Show ${view.site.name}`,
      text: `SidePulze needs access to ${host} to load it here with your own login.`,
      actions: [
        {
          label: 'Allow Access',
          primary: true,
          run: async () => {
            if (await requestAccess([view.site])) {
              await beforeLoad();
              clearNotice(view);
              loadFrame(view);
            }
          },
        },
      ],
    });
  }

  function watchLoad(view) {
    clearTimeout(view.timer);
    const loadedAt = Date.now();
    view.timer = setTimeout(() => {
      // A report from just before the load event counts too: the content
      // script can run a moment before the frame's load event fires.
      if (reporterSeen && !(view.lastReport >= loadedAt - LOAD_GRACE_MS)) showBlocked(view);
    }, LOAD_GRACE_MS);
  }

  function loadFrame(view, url) {
    view.frame?.remove();
    const frame = document.createElement('iframe');
    frame.name = `sidepulze:${view.site.id}`;
    frame.title = view.site.name;
    frame.allow = FRAME_ALLOW;
    frame.hidden = view.site.id !== activeId;
    frame.addEventListener('load', () => watchLoad(view));
    frame.src = url ?? lastUrls[view.site.id] ?? view.site.url;
    frames.append(frame);
    view.frame = frame;
  }

  function reload(view) {
    clearNotice(view);
    loadFrame(view, view.url);
  }

  async function open(view) {
    if (view.frame || view.notice) return;
    if (await hasAccess(view.site)) loadFrame(view);
    else showNeedsAccess(view);
  }

  function activate(siteId) {
    const view = views.get(siteId);
    if (!view) return;
    activeId = siteId;
    saveActiveSite(siteId);

    for (const other of views.values()) {
      const current = other === view;
      if (other.frame) other.frame.hidden = !current || Boolean(other.notice);
      if (other.notice) other.notice.hidden = !current;
    }
    for (const tab of tabBar.children) {
      tab.setAttribute('aria-selected', String(tab.dataset.siteId === siteId));
    }
    fitTabs();
    open(view);
  }

  function showEmpty() {
    frames.querySelector('.empty')?.remove();
    if (sites.length) return;
    const empty = document.createElement('div');
    empty.className = 'notice empty';
    const heading = document.createElement('h2');
    heading.textContent = 'No Sites Are Turned On';
    const text = document.createElement('p');
    text.textContent = 'Turn on a site or add your own in settings.';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button primary';
    button.textContent = 'Open Settings';
    button.addEventListener('click', () => onOpenSettings(true));
    empty.append(heading, text, button);
    frames.append(empty);
  }

  /** Shows the given (turned-on) sites, keeping frames that are still valid. */
  function setSites(nextSites, preferredId) {
    sites = nextSites;
    const next = new Map(nextSites.map((site) => [site.id, site]));

    for (const [id, view] of views) {
      const site = next.get(id);
      if (!site || site.url !== view.site.url) {
        // Removed, turned off, or its address changed: drop the old frame.
        // A changed address also forgets the old last page.
        if (site) {
          delete lastUrls[id];
          clearLastUrl(id);
        }
        clearTimeout(view.timer);
        view.frame?.remove();
        view.notice?.remove();
        views.delete(id);
      } else {
        view.site = site;
      }
    }
    for (const site of nextSites) {
      if (!views.has(site.id)) views.set(site.id, { site, frame: null, notice: null, lastReport: 0 });
    }

    tabBar.replaceChildren(...nextSites.map(renderTab));
    showEmpty();
    fitTabs();

    const target = views.has(activeId) ? activeId : views.has(preferredId) ? preferredId : nextSites[0]?.id;
    if (target) {
      activeId = null;
      activate(target);
    }
  }

  /** The site a report came from: by frame name, or else by address. */
  function viewForReport(siteId, url) {
    if (siteId && views.has(siteId)) return views.get(siteId);
    const host = hostOf(url);
    if (!host) return null;
    for (const view of views.values()) {
      if (view.site.domains.some((domain) => host === domain || host.endsWith(`.${domain}`))) return view;
    }
    return null;
  }

  /** A report from a site's content script: it loaded, and it's on this page. */
  function handleReport(siteId, url, icon) {
    const view = viewForReport(siteId, url);
    if (!view) return;
    siteId = view.site.id;
    if (!reporterSeen) {
      reporterSeen = true;
      saveReporterSeen();
    }
    view.lastReport = Date.now();
    view.url = url;
    if (view.notice && view.frame) clearNotice(view);
    if (isOwnPage(view.site, url)) {
      lastUrls[siteId] = url;
      saveLastUrl(siteId, url);
      // Remember the site's own icon and show it now if it's new.
      if (!view.site.icon && typeof icon === 'string' && icon.startsWith('https://') && siteIcons[siteId] !== icon) {
        siteIcons[siteId] = icon;
        saveSiteIcon(siteId, icon);
        const tab = [...tabBar.children].find((button) => button.dataset.siteId === siteId);
        tab?.replaceChildren(...tabFace(view.site, icon));
      }
    }
  }

  /** The right-click menu for one tab. Opening it also switches to that tab. */
  function openTabMenu(siteId, x, y, button) {
    const view = views.get(siteId);
    if (!view) return;
    onOpenSettings(false);
    activate(siteId);
    const current = () => view.url ?? lastUrls[siteId] ?? view.site.url;
    const copy = (text) => navigator.clipboard.writeText(text).catch(() => {});
    const index = sites.findIndex((site) => site.id === siteId);
    showMenu(
      x,
      y,
      [
        { label: 'Reload', run: () => reload(view) },
        {
          label: 'Go to Start Page',
          run: () => {
            delete lastUrls[siteId];
            clearLastUrl(siteId);
            view.url = null;
            clearNotice(view);
            loadFrame(view, view.site.url);
          },
        },
        'separator',
        { label: 'Open in a New Tab', run: () => chrome.tabs.create({ url: current() }) },
        { label: 'Copy URL', run: () => copy(current()) },
        { label: 'Copy Domain', run: () => copy(hostOf(current()) ?? '') },
        'separator',
        ...(index > 0 ? [{ label: 'Move Left', run: () => onMove(siteId, -1) }] : []),
        ...(index < sites.length - 1 ? [{ label: 'Move Right', run: () => onMove(siteId, 1) }] : []),
        ...(sites.length > 1 ? ['separator'] : []),
        { label: `Turn Off ${view.site.name}`, run: () => onTurnOff(siteId) },
      ],
      button,
    );
  }

  return { setSites, activate, handleReport };
}
