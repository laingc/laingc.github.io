// Visual essay pages load the shared engine and their own scenes.js with a ?v= stamp: a hash of the file.
// Browsers cache scripts for hours but pages for minutes, so without the stamp a fresh page can run against
// a cached older engine and fail. `node scripts/visual-essays.mjs` rewrites the stamps in static/;
// scripts/check.mjs fails the build when a stamp is stale.
import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REF = /\b(src|href)="(\/visual-essays\/engine\.(?:js|css)|scenes\.js)(?:\?v=([^"]*))?"/g;

const versionOf = async file => {
  try { return createHash('sha256').update(await readFile(file)).digest('hex').slice(0, 10); } catch { return null; }
};

/** The stamped references in one page: [{ ref, have, want, match, attr }], want null for a missing file. siteDir is static/ or public/. */
export async function stamps(html, pageFile, siteDir) {
  const found = [];
  for (const m of html.matchAll(REF)) {
    const [match, attr, ref, have = ''] = m;
    const file = ref.startsWith('/') ? path.join(siteDir, ref) : path.join(path.dirname(pageFile), ref);
    found.push({ ref, have, want: await versionOf(file), match, attr });
  }
  return found;
}

async function stampAll(root) {
  const siteDir = path.join(root, 'static');
  const blog = path.join(siteDir, 'blog');
  let changed = 0;
  for (const slug of await readdir(blog)) {
    const page = path.join(blog, slug, 'visual-essay', 'index.html');
    let html;
    try { html = await readFile(page, 'utf8'); } catch { continue; }
    let next = html;
    for (const s of await stamps(html, page, siteDir)) {
      if (s.want && s.have !== s.want) next = next.replace(s.match, `${s.attr}="${s.ref}?v=${s.want}"`);
    }
    if (next !== html) { await writeFile(page, next); changed++; console.log(`Stamped ${path.relative(root, page)}`); }
  }
  console.log(changed ? `Updated ${changed} page(s).` : 'All visual essay stamps are current.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await stampAll(fileURLToPath(new URL('../', import.meta.url)));
