// Runs inside each site loaded in the SidePulze panel and tells the panel
// which page it's on, so the panel can reopen it next time.
//
// It only reports when this page is a direct frame of the SidePulze panel.
// In a normal browser tab, or nested deeper inside a site, it does nothing.
(() => {
  const panelOrigin = new URL(chrome.runtime.getURL('/')).origin;
  const ancestors = location.ancestorOrigins;
  const inPanel =
    window.top !== window &&
    window.parent === window.top &&
    ancestors?.length === 1 &&
    ancestors[0] === panelOrigin;
  if (!inPanel) return;

  let lastReported = null;

  function report() {
    if (location.href === lastReported) return;
    lastReported = location.href;
    chrome.runtime
      .sendMessage({ type: 'sidepulze:page-url', url: location.href })
      .catch(() => {}); // The panel may already be closing.
  }

  report();
  // Chat apps change the URL without reloading (new chat, open old chat).
  // The Navigation API sees those changes; the timer is a fallback.
  window.navigation?.addEventListener('currententrychange', report);
  setInterval(report, 2000);
})();
