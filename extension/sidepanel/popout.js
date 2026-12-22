// The pop-out window. Chrome unloads the side panel whenever it closes, so
// every site reloads. A separate SidePulze window can be minimized instead,
// which keeps every site exactly as it was. There is at most one such window;
// asking again brings the existing one back. From the window, "Back to Side
// Panel" reopens the side panel in the browser window you used last and
// closes the pop-out.

const WINDOW_KEY = 'popoutWindowId';
const RETURN_KEY = 'popoutReturnWindowId';
const WIDTH = 420;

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
  const created = await chrome.windows.create({
    url: chrome.runtime.getURL('sidepanel/sidepanel.html?mode=window'),
    type: 'popup',
    width: WIDTH,
    height,
    left: Math.max(0, screen.availLeft + screen.availWidth - WIDTH),
    top: screen.availTop,
    focused: true,
  });
  await chrome.storage.session.set({ [WINDOW_KEY]: created.id });
}
