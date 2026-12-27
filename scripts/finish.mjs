// What is added to the built site: Markdown of each page, llms.txt, sitemap, headers, redirects and the
// content security policy of each page.
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { SITE_URL } from '../site.config.mjs';

const out = 'build/client';
const site = JSON.parse(readFileSync('generated/site.json', 'utf8'));
const write = (file, data) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
};

const pages = site.pages.map((p) => ({ ...p, body: readFileSync(join('generated/md', `${p.url}.md`), 'utf8') }));
for (const p of pages) write(join(out, 'docs', `${p.url}.md`), p.body);

const intro = `> Rattle is a programming language that proves your code does what you say it does. You write functions as in Rust, and contracts and proofs in AnTT, a proof assistant. These pages are for ${site.release}.`;
const list = site.groups
  .map(({ name }) => `## ${name}\n\n${pages.filter((p) => p.group === name).map((p) => `- [${p.title}](${SITE_URL}/docs/${p.url}.md): ${p.about}`).join('\n')}`)
  .join('\n\n');
write(join(out, 'llms.txt'), `# Rattle documentation\n\n${intro}\n\n${list}\n`);
write(join(out, 'llms-full.txt'), `# Rattle documentation\n\n${intro}\n\n${pages.map((p) => `<!-- ${SITE_URL}/docs/${p.url} -->\n\n${p.body}`).join('\n')}`);

const addresses = pages.map((p) => `/docs/${p.url}`);
write(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses.map((a) => `<url><loc>${SITE_URL}${a}</loc></url>`).join('\n')}\n</urlset>\n`);
write(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
// The docs begin at their first page. Not 301, which browsers keep: another page may come first one day.
// An address that changes gets a line here.
write(join(out, '_redirects'), ['/', '/docs', '/docs/'].map((from) => `${from} ${addresses[0]} 302\n`).join(''));

// Cloudflare reads 404.html for every address without a file.
copyFileSync(join(out, '404/index.html'), join(out, '404.html'));
rmSync(join(out, '404'), { recursive: true });
// The router's page for unknown addresses, which 404.html replaces. It is index.html, as `/` has no page.
rmSync(join(out, 'index.html'));

// The policy sits in each page, because the hashes of its inline scripts differ from page to page and
// _headers allows 100 rules of 2,000 characters.
for (const file of readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const path = join(out, file);
  const html = readFileSync(path, 'utf8');
  const hashes = new Set();
  for (const [, attributes, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))
    if (!/\ssrc=/.test(attributes) && body) hashes.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`);
  const policy = [
    "default-src 'none'",
    `script-src 'self' ${[...hashes].join(' ')}`,
    "style-src 'self'",
    // Fumadocs and the highlighter set colors and sizes in style attributes; the dialogs add style elements.
    "style-src-elem 'self' 'unsafe-inline'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  if (!html.includes('<head>')) throw new Error(`finish: ${path} has no <head>`);
  writeFileSync(path, html.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="${policy}"/>`));
}

write(
  join(out, '_headers'),
  `/*
  Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'self'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), geolocation=(), microphone=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Strict-Transport-Security: max-age=31536000

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=604800

/docs/*.md
  Content-Type: text/markdown; charset=utf-8
  Link: <${SITE_URL}/docs/:splat>; rel="canonical"

/docs/*.data
  X-Robots-Tag: noindex

/search-index.json
  X-Robots-Tag: noindex

/llms-full.txt
  X-Robots-Tag: noindex
`,
);
console.log(`finish: ${pages.length} pages`);
