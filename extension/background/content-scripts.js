// Registers the small script that runs inside each site in the panel (see
// content/url-reporter.js). It's registered here rather than in the
// manifest because the list of sites changes when you add your own.

const SCRIPT_ID = 'url-reporter';

export async function applyContentScripts(matches) {
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });
  if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
  if (!matches.length) return;

  await chrome.scripting.registerContentScripts([
    {
      id: SCRIPT_ID,
      js: ['content/url-reporter.js'],
      matches,
      allFrames: true,
      runAt: 'document_idle',
      persistAcrossSessions: true,
    },
  ]);
}
