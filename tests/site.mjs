// The built site as Cloudflare serves it: headers, redirects, the 404 page and the files for programs.
import assert from 'node:assert/strict';
import { SITE_URL } from '../site.config.mjs';
import { withServer } from './server.mjs';

await withServer(async (base) => {
  const get = (path) => fetch(base + path, { redirect: 'manual' });
  const start = '/docs/what-is-rattle';
  const missing = await get('/docs/no-such-page');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Page not found/);
  for (const path of ['/', '/docs/', '/docs']) {
    const moved = await get(path);
    assert.equal(moved.status, 302, path);
    assert.equal(moved.headers.get('location'), start, path);
  }
  // A page and its Markdown copy point to the same address, including below a subdirectory.
  const map = await get('/sitemap.xml');
  assert.equal(map.status, 200);
  const sitemap = await map.text();
  for (const path of [start, '/docs/language/loops']) {
    const url = SITE_URL + path;
    const page = await get(path);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
    assert.doesNotMatch(page.headers.get('x-robots-tag') ?? '', /noindex/i);
    const html = await page.text();
    assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'sha256-/);
    assert.ok(html.includes(`<link rel="canonical" href="${url}"`), path);
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), path);
    const markdown = await get(`${path}.md`);
    assert.equal(markdown.status, 200);
    // Wrangler's local proxy rewrites our origin in response headers, but not in HTML or XML.
    const origin = process.env.TEST_URL ? SITE_URL : base;
    assert.equal(markdown.headers.get('link'), `<${origin}${path}>; rel="canonical"`);
    assert.match(markdown.headers.get('content-type'), /^text\/markdown/);
    assert.match(await markdown.text(), /^# /);
  }
  const slashed = await get('/docs/language/loops/');
  assert.equal(slashed.status, 307);
  assert.equal(slashed.headers.get('location'), '/docs/language/loops');
  for (const path of ['/docs/language/loops.data', '/search-index.json', '/llms-full.txt']) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex', path);
    if (path === '/llms-full.txt') assert.match(await response.text(), /# When a proof fails/);
  }
  // A page with drawings has a plain form for programs: no tags, and the code and outputs in it.
  const plain = await (await get('/docs/first-proof.md')).text();
  assert.doesNotMatch(plain, /<(Contract|Counterexample|Try|Note|Invariant|Systems?|Path|Compare|Side|InputSquare)\b/);
  assert.match(plain, /fn midpoint/);
  assert.match(plain, /Proved `mid`/);
  const list = await (await get('/llms.txt')).text();
  assert.match(list, /^## Learn$/m);
  assert.match(list, /\/docs\/learn\/loops\.md\): ./);
  assert.doesNotMatch(list, /object Object/);
  for (const path of ['/llms.txt', '/social.png', '/favicon.svg'])
    assert.equal((await get(path)).status, 200, path);
  console.log('site: headers, redirects, 404 and files: ok');
});
