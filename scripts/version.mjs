// Points the install snippets at the version in package.json, so a page that
// pins a release pins the one it describes.
//   node scripts/version.mjs           rewrite the pages below
//   node scripts/version.mjs --check   fail if one of them names another version
// `npm version` runs it before the version commit (see "version" in package.json).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

// Hand-written pages with a CDN snippet. scripts/llms.mjs and test/skill.mjs
// read the version themselves.
const PAGES = ['skills/orbit/SKILL.md', 'docs/install.html', 'docs/migrating.html', 'docs/kit/index.html'];
const PINNED = /(@zumer\/orbit@)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/g;

/** The same text with every pinned @zumer/orbit URL on the current version. */
export const pin = text => text.replace(PINNED, '$1' + version);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const stale = [];
  for (const page of PAGES) {
    const path = join(root, page);
    const text = readFileSync(path, 'utf8');
    const pinned = pin(text);
    if (pinned === text) continue;
    stale.push(page);
    if (!check) writeFileSync(path, pinned);
  }
  if (check && stale.length) {
    console.error(`These pages pin another version than ${version}: ${stale.join(', ')}. Run node scripts/version.mjs`);
    process.exitCode = 1;
  } else {
    console.log(stale.length ? `Pinned @zumer/orbit@${version} in ${stale.join(', ')}` : `Install snippets pin @zumer/orbit@${version}`);
  }
}
