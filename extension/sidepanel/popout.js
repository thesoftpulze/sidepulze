// The pop-out window. Chrome unloads the side panel whenever it closes, so
// every site reloads. A separate SidePulze window can be minimized instead,
// which keeps every site exactly as it was. There is at most one such window;
// asking again brings the existing one back. From the window, "Back to Side
// Panel" reopens the side panel in the browser window you used last and
// closes the pop-out. The window has two widths: Wide (a setting, 400 by
// default) and Narrow, a thin strip of tab icons at the edge of the screen.

const WINDOW_KEY = 'popoutWindowId';
const RETURN_KEY = 'popoutReturnWindowId';
const WIDTH_KEY = 'popoutWidth';
export const DEFAULT_WIDE_WIDTH = 400;
export const MIN_WIDE_WIDTH = 360;
export const MAX_WIDE_WIDTH = 1200;
// Narrow asks for a thin strip; Chrome may keep the window a little wider.
const NARROW_WIDTH = 64;
/** Below this width the panel shows the narrow strip of tab icons. */
export const NARROW_BELOW = 240;

/** The width the pop-out window opens at, and goes back to from Narrow. */
export async function wideWidth() {
  const { [WIDTH_KEY]: width } = await chrome.storage.local.get(WIDTH_KEY);
  return Number.isFinite(width) ? Math.min(MAX_WIDE_WIDTH, Math.max(MIN_WIDE_WIDTH, width)) : DEFAULT_WIDE_WIDTH;
}

export async function saveWideWidth(width) {
  const clean = Math.min(MAX_WIDE_WIDTH, Math.max(MIN_WIDE_WIDTH, Math.round(width)));
  await chrome.storage.local.set({ [WIDTH_KEY]: clean });
  return clean;
}

/** True while the pop-out window is narrow enough to show only icons. */
export function isNarrow() {
  return window.innerWidth < NARROW_BELOW;
}

/**
 * Switches the pop-out window between Wide and Narrow, keeping its right
 * edge where it is, so it stays docked to the side of the screen.
 */
export async function setNarrow(narrow) {
  const win = await chrome.windows.getCurrent();
  const right = (win.left ?? 0) + (win.width ?? 0);
  const width = narrow ? NARROW_WIDTH : await wideWidth();
  await chrome.windows.update(win.id, {
    state: 'normal',
    width,
    left: Math.max(screen.availLeft ?? 0, right - width),
  });
}

/** True when this page is running in the pop-out window, not the side panel. */
export const inPopout = new URLSearchParams(location.search).get('mode') === 'window';

async function existingWindow() {
  const { [WINDOW_KEY]: id } = await chrome.storage.session.get(WINDOW_KEY);
  if (typeof id !== 'number') return null;
  try {
    return await chrome.windows.get(id);
  } catch {
    return null; // The window was closed.
  }
}

/** Closes the pop-out window if one is open, so only one SidePulze runs. */
export async function closePopout() {
  const current = await existingWindow();
  if (current) await chrome.windows.remove(current.id);
  await chrome.storage.session.remove(WINDOW_KEY);
}

// Chrome only opens the side panel straight from a click, so the window to
// return to is worked out ahead of time: the one the pop-out came from, then
// whichever normal browser window was focused last.
let returnWindowId = null;

async function rememberIfNormal(windowId) {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  try {
    const win = await chrome.windows.get(windowId);
    if (win.type === 'normal') returnWindowId = win.id;
  } catch {
    // The window closed meanwhile.
  }
}

/** Sets up "Back to Side Panel" in the pop-out window. */
export async function trackReturnWindow() {
  const { [RETURN_KEY]: from } = await chrome.storage.session.get(RETURN_KEY);
  if (typeof from === 'number') await rememberIfNormal(from);
  if (returnWindowId === null) {
    const [last] = await chrome.windows.getAll({ windowTypes: ['normal'] });
    if (last) returnWindowId = last.id;
  }
  chrome.windows.onFocusChanged.addListener(rememberIfNormal);
  chrome.windows.onRemoved.addListener((id) => {
    if (id === returnWindowId) returnWindowId = null;
  });
}

/**
 * Opens the side panel in the browser window to return to, then closes this
 * pop-out. Returns false when there is no browser window to return to.
 */
export async function backToSidePanel() {
  if (returnWindowId === null) return false;
  // Called first, while Chrome still counts the click.
  await chrome.sidePanel.open({ windowId: returnWindowId });
  await chrome.storage.session.remove(WINDOW_KEY);
  window.close();
  return true;
}

/** Opens the pop-out window, or brings back the one already open. */
export async function openPopout() {
  const current = await existingWindow();
  if (current) {
    await chrome.windows.update(current.id, { state: 'normal', focused: true });
    return;
  }
  const from = await chrome.windows.getCurrent();
  await chrome.storage.session.set({ [RETURN_KEY]: from.id });
  const height = Math.min(900, screen.availHeight);
  const width = await wideWidth();
  const created = await chrome.windows.create({
    url: chrome.runtime.getURL('sidepanel/sidepanel.html?mode=window'),
    type: 'popup',
    width,
    height,
    left: Math.max(0, screen.availLeft + screen.availWidth - width),
    top: screen.availTop,
    focused: true,
  });
  await chrome.storage.session.set({ [WINDOW_KEY]: created.id });
}
