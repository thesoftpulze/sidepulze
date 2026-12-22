// A site's icon for the tab bar and settings list. Uses the icon the user
// chose if there is one. Otherwise it tries the icon file the
// built-in list names, then the icon found on the site's own page the last
// time it loaded in the panel, then Chrome's favicon cache (which only has
// sites you've visited), then shows the first letter of the site's name.
//
// Some icons are drawn in white or black only, like ChatGPT's, and vanish on a
// panel of the same colour. Once an icon loads, markTone() checks its pixels and
// tags it data-tone="light" or "dark", and the stylesheet puts it on a small
// contrasting tile in the theme where it would vanish.

function faviconUrl(pageUrl) {
  const url = new URL(chrome.runtime.getURL('/_favicon/'));
  url.searchParams.set('pageUrl', pageUrl);
  url.searchParams.set('size', '32');
  return url.toString();
}

function letterIcon(className, text, color) {
  const letter = document.createElement('span');
  letter.className = `${className} letter-icon`;
  letter.setAttribute('aria-hidden', 'true');
  letter.textContent = text;
  if (color) {
    letter.style.background = color;
    letter.style.color = color === '#f5a524' ? '#17203d' : '#ffffff';
  }
  if ([...text].length > 1 || /\p{Extended_Pictographic}/u.test(text)) letter.classList.add('small-text');
  return letter;
}

export function siteIcon(site, className, foundIcon) {
  // An icon the user chose wins over everything else.
  if (site.customIcon?.text) return letterIcon(className, site.customIcon.text, site.customIcon.color);
  if (site.customIcon?.image) {
    const img = document.createElement('img');
    img.className = className;
    img.alt = '';
    img.draggable = false;
    img.src = site.customIcon.image;
    return img;
  }
  const sources = [site.icon, foundIcon, faviconUrl(site.url)].filter(Boolean);
  const img = document.createElement('img');
  img.className = className;
  img.alt = '';
  img.draggable = false; // the tab itself is what gets dragged
  img.src = sources.shift();
  img.addEventListener('load', () => markTone(img));
  img.addEventListener('error', () => {
    const next = sources.shift();
    if (next) {
      img.src = next;
      return;
    }
    img.replaceWith(letterIcon(className, site.name.trim().charAt(0).toUpperCase()));
  });
  return img;
}

const LIGHT_BG = [255, 255, 255];
const DARK_BG = [15, 21, 41];
const LOW_CONTRAST = 1.8;
const SHARE = 0.85;

function luminance([r, g, b]) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function blend(pixel, alpha, bg) {
  return pixel.map((c, i) => c * alpha + bg[i] * (1 - alpha));
}

// Icons from other sites can't be read from an <img> directly, so fetch them
// (the panel can, for sites it has access to). Chrome's own favicon cache and
// packaged files are same-origin and read as they are. An icon kept on another
// host, like Gemini's on gstatic.com, is skipped rather than fetched, because
// without access Chrome blocks the request and logs a CORS error.
async function readableSource(img) {
  const src = img.currentSrc || img.src;
  if (src.startsWith(location.origin) || src.startsWith('data:')) return img;
  const { origin } = new URL(src);
  if (!(await chrome.permissions.contains({ origins: [`${origin}/*`] }))) throw new Error('No access to the icon');
  const response = await fetch(src);
  if (!response.ok) throw new Error(`icon ${response.status}`);
  return createImageBitmap(await response.blob());
}

export function toneOf(data) {
  let visible = 0;
  let faintOnLight = 0;
  let faintOnDark = 0;
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3] / 255;
    if (alpha < 0.1) continue;
    const pixel = [data[i], data[i + 1], data[i + 2]];
    visible += 1;
    if (contrast(blend(pixel, alpha, LIGHT_BG), LIGHT_BG) < LOW_CONTRAST) faintOnLight += 1;
    if (contrast(blend(pixel, alpha, DARK_BG), DARK_BG) < LOW_CONTRAST) faintOnDark += 1;
  }
  if (!visible) return '';
  if (faintOnLight / visible >= SHARE) return 'light';
  if (faintOnDark / visible >= SHARE) return 'dark';
  return '';
}

async function markTone(img) {
  try {
    const source = await readableSource(img);
    const size = 32;
    const canvas = new OffscreenCanvas(size, size);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(source, 0, 0, size, size);
    const tone = toneOf(context.getImageData(0, 0, size, size).data);
    if (tone) img.dataset.tone = tone;
    else delete img.dataset.tone;
  } catch {
    // Can't read this icon; leave it as it is.
  }
}
