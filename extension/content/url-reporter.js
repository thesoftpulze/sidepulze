// Runs inside each site loaded in the SidePulze panel. It tells the panel
// that the site loaded and which page it's on, so the panel can reopen the
// same page next time and can tell a loaded site from a blocked one.
//
// It also passes on the address of the site's icon (from the page's own
// <link rel="icon">), never anything else from the page.
//
// The panel names each frame "sidepulze:<site id>". If a site has renamed
// its window, the panel matches the page by its address instead. The script
// only reports when this page is a direct frame of the SidePulze panel. In a
// normal browser tab, or nested deeper inside a site, it does nothing.
(() => {
  const panelOrigin = new URL(chrome.runtime.getURL('/')).origin;
  const ancestors = location.ancestorOrigins;
  const inPanel =
    window.top !== window &&
    window.parent === window.top &&
    ancestors?.length === 1 &&
    ancestors[0] === panelOrigin;
  const siteId = window.name.startsWith('sidepulze:') ? window.name.slice('sidepulze:'.length) : null;
  if (!inPanel) return;

  // The site's own icon, so the tab bar can show it even for sites Chrome
  // has no cached icon for yet. Prefers an SVG or a 32px or larger icon.
  function iconUrl() {
    const links = [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')];
    const score = (link) => {
      if (link.type === 'image/svg+xml' || link.href.endsWith('.svg')) return 3;
      const size = parseInt(link.sizes?.value, 10) || 0;
      return size >= 32 ? 2 : 1;
    };
    const best = links.filter((link) => link.href.startsWith('https://')).sort((a, b) => score(b) - score(a))[0];
    return best?.href ?? new URL('/favicon.ico', location.origin).href;
  }

  let lastReported = null;

  function report() {
    if (location.href === lastReported) return;
    lastReported = location.href;
    chrome.runtime
      .sendMessage({ type: 'sidepulze:page', siteId, url: location.href, icon: iconUrl() })
      .catch(() => {}); // The panel may already be closing.
  }

  report();
  // Chat apps change the URL without reloading (new chat, open old chat).
  // The Navigation API sees those changes; the timer is a fallback.
  window.navigation?.addEventListener('currententrychange', report);
  setInterval(report, 2000);
})();
