// Renders the extension's PNG icons from the SVGs in brand/.
// Needs one dev-only package, not committed:
//   npm i --no-save @resvg/resvg-js && node scripts/render-icons.mjs
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const small = readFileSync(`${root}brand/sidepulze-mark-small.svg`, 'utf8');
const full = readFileSync(`${root}brand/sidepulze-mark.svg`, 'utf8');

// The 16px icon uses the simplified mark; larger sizes use the full mark.
// The 128px icon keeps 16px of clear space on each side, as the Chrome Web
// Store asks for.
const sizes = [
  { size: 16, svg: small, art: 16 },
  { size: 32, svg: full, art: 32 },
  { size: 48, svg: full, art: 48 },
  { size: 128, svg: full, art: 96 },
];

for (const { size, svg, art } of sizes) {
  const pad = (size - art) / 2;
  const framed = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <image x="${pad}" y="${pad}" width="${art}" height="${art}" href="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"/>
  </svg>`;
  const png = new Resvg(framed, { fitTo: { mode: 'width', value: size } }).render().asPng();
  writeFileSync(`${root}extension/icons/icon-${size}.png`, png);
}
console.log('Icons written to extension/icons/');
