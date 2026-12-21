// A site's icon for the tab bar and settings list. Tries the site's own
// icon file (if it names one), then Chrome's favicon cache, then shows the
// first letter of the site's name.

function faviconUrl(pageUrl) {
  const url = new URL(chrome.runtime.getURL('/_favicon/'));
  url.searchParams.set('pageUrl', pageUrl);
  url.searchParams.set('size', '32');
  return url.toString();
}

export function siteIcon(site, className) {
  const sources = [site.icon, faviconUrl(site.url)].filter(Boolean);
  const img = document.createElement('img');
  img.className = className;
  img.alt = '';
  img.src = sources.shift();
  img.addEventListener('error', () => {
    const next = sources.shift();
    if (next) {
      img.src = next;
      return;
    }
    const letter = document.createElement('span');
    letter.className = `${className} letter-icon`;
    letter.setAttribute('aria-hidden', 'true');
    letter.textContent = site.name.trim().charAt(0).toUpperCase();
    img.replaceWith(letter);
  });
  return img;
}
