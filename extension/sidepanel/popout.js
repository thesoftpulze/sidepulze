// The pop-out window. Chrome unloads the side panel whenever it closes, so
// every site reloads. A separate SidePulze window can be minimized instead,
// which keeps every site exactly as it was. There is at most one such window;
// asking again brings the existing one back.

const WINDOW_KEY = 'popoutWindowId';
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

/** Opens the pop-out window, or brings back the one already open. */
export async function openPopout() {
  const current = await existingWindow();
  if (current) {
    await chrome.windows.update(current.id, { state: 'normal', focused: true });
    return;
  }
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
