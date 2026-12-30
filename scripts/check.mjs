// Every link and every section named in the built pages or in the search has to exist.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SITE_URL } from '../site.config.mjs';

const out = 'build/client';
const html = new Map();
const read = (file) => {
  if (!html.has(file)) {
    const text = readFileSync(file, 'utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g, '');
    html.set(file, { ids: new Set([...text.matchAll(/\sid="([^"]*)"/g)].map((m) => decode(m[1]))), links: [...text.matchAll(/<(?:a|link|img|script)\s[^>]*?(?:href|src)="([^"]*)"/g)].map((m) => decode(m[1])) });
  }
  return html.get(file);
};
const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"');
const fileOf = (path) => {
  const file = join(out, decodeURIComponent(path));
  if (existsSync(file) && statSync(file).isFile()) return file;
  const index = join(file, 'index.html');
  // Pages are linked without a trailing slash (html_handling in wrangler.jsonc); "/" is the only folder.
  return (path === '/' || !path.endsWith('/')) && existsSync(index) ? index : null;
};

const errors = [];
let count = 0;
const files = readdirSync(out, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
for (const name of files) {
  const file = join(out, name);
  const address = `/${name.replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '')}`;
  for (const link of read(file).links) {
    const url = new URL(link, SITE_URL + address);
    if (url.origin !== SITE_URL) continue;
    count++;
    const target = fileOf(url.pathname);
    if (!target) errors.push(`${address} links to ${link}: no such file`);
    else if (url.hash && target.endsWith('.html') && !read(target).ids.has(decodeURIComponent(url.hash.slice(1))))
      errors.push(`${address} links to ${link}: no such section`);
  }
}
const index = JSON.parse(readFileSync(join(out, 'search-index.json'), 'utf8'));
for (const [page, , anchor] of index.sections) {
  if (!anchor) continue;
  count++;
  const { url } = index.pages[page];
  if (!read(fileOf(`/docs/${url}`)).ids.has(anchor)) errors.push(`the search links to /docs/${url}#${anchor}: no such section`);
}

if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exit(1);
}
console.log(`check: ${count} links in ${files.length} pages: ok`);
