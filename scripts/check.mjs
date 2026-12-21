// Quick sanity check with no dependencies: the manifest parses, every file
// it points to exists, and every JS file is valid syntax.
// Run: node scripts/check.mjs
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../extension/', import.meta.url));
const problems = [];

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const referenced = [
  manifest.background?.service_worker,
  manifest.side_panel?.default_path,
  ...Object.values(manifest.icons ?? {}),
  ...Object.values(manifest.action?.default_icon ?? {}),
  ...(manifest.content_scripts ?? []).flatMap((entry) => entry.js ?? []),
].filter(Boolean);
for (const file of referenced) {
  if (!existsSync(join(root, file))) problems.push(`manifest points to a missing file: ${file}`);
}

// Built-ins that are on by default must be covered by host_permissions, or
// they'd ask for access on a fresh install instead of just working.
const { BUILT_IN_SITES, matchPatterns } = await import(join(root, 'shared/sites.js'));
const granted = new Set(manifest.host_permissions ?? []);
for (const site of BUILT_IN_SITES.filter((s) => s.enabled)) {
  for (const pattern of matchPatterns([site])) {
    if (!granted.has(pattern)) problems.push(`host_permissions is missing ${pattern} for ${site.name}`);
  }
}

function jsFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return jsFiles(path);
    return path.endsWith('.js') ? [path] : [];
  });
}

for (const file of jsFiles(root)) {
  try {
    execFileSync(process.execPath, ['--check', '--input-type=module'], {
      input: readFileSync(file),
      stdio: ['pipe', 'ignore', 'pipe'],
    });
  } catch (error) {
    problems.push(`${relative(root, file)}: ${error.stderr.toString().trim()}`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('OK: manifest and', jsFiles(root).length, 'JS files look fine.');
